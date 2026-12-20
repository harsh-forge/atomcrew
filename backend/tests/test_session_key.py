"""SPEC-P0.5b: the visitor's own Groq key on the shared demo (D-30, D-59)."""
from __future__ import annotations

import pytest
from fastapi import HTTPException
from langchain_core.messages import AIMessage
from langchain_core.runnables import Runnable

from app.ai import model_providers as mp
from app.core import config
from app.core.session_key import SESSION_KEY_HEADER, validate_session_key
from app.providers import AllProvidersFailed, Candidate, ErrorInfo, ErrorKind, GroqProvider, Notice

KEY = "gsk_" + "a1B2" * 10


@pytest.fixture
def enabled(monkeypatch):
    monkeypatch.setattr(config, "SESSION_KEYS_ENABLED", True)


# ---------------------------------------------------------------- header validation

def test_no_header_is_the_normal_path():
    assert validate_session_key(None, enabled=False) is None


def test_header_refused_when_the_feature_is_off():
    with pytest.raises(HTTPException) as err:
        validate_session_key(KEY, enabled=False)
    assert err.value.status_code == 400 and KEY not in err.value.detail


@pytest.mark.parametrize("bad", ["", "sk-openai-123", "gsk_short", "gsk_" + "a" * 300, "gsk_bad key with spaces x"])
def test_malformed_key_is_400_and_never_echoed(bad):
    with pytest.raises(HTTPException) as err:
        validate_session_key(bad, enabled=True)
    assert err.value.status_code == 400 and (not bad or bad not in err.value.detail)


def test_valid_key_is_trimmed():
    assert validate_session_key(f"  {KEY} ", enabled=True) == KEY


def test_desktop_mode_never_enables_it():
    import inspect

    assert "not DESKTOP and" in inspect.getsource(config).split("SESSION_KEYS_ENABLED =", 1)[1].splitlines()[0]


# ---------------------------------------------------------------- the chat model

class FakeChat(Runnable):
    """Records the bindings applied to it."""

    def __init__(self, name: str, bound: tuple = ()):
        self.name, self.bound = name, bound

    def bind_tools(self, tools, **kwargs):
        return FakeChat(self.name, (*self.bound, ("tools", tuple(tools))))

    def bind(self, **kwargs):
        return FakeChat(self.name, (*self.bound, ("bind", tuple(sorted(kwargs)))))

    def invoke(self, input, config=None, **kwargs):
        return AIMessage(content=self.name)


def test_without_a_session_key_the_server_chat_answers():
    chat = mp.SessionAwareChat(FakeChat("server"), json_mode=False)
    assert chat.invoke("hi").content == "server"


def test_session_key_answers_on_the_visitor_chat_with_bindings_replayed(monkeypatch):
    built = []

    def fake_session_chat(key, *, json_mode=False, settings=None):
        built.append((key, json_mode))
        return FakeChat("visitor")

    monkeypatch.setattr(mp, "session_chat", fake_session_chat)
    chat = mp.SessionAwareChat(FakeChat("server"), json_mode=True).bind_tools(["calc"]).bind(stop=1)
    assert chat.server.bound == (("tools", ("calc",)), ("bind", ("stop",)))
    with mp.use_session_key(KEY):
        target = chat.target()
        assert chat.invoke("hi").content == "visitor"
    assert built[0] == (KEY, True)
    assert target.bound == chat.server.bound
    assert chat.target() is chat.server  # restored after the block


def test_session_chat_uses_only_the_visitor_key_and_its_own_breaker():
    settings = mp.ProviderSettings(
        order=("groq", "openai"), groq_key="server-key", groq_model="m1", groq_fallbacks=("m2",),
        openai_key="ok", openai_model="gpt", anthropic_key="", anthropic_model="", ollama_url="", ollama_model="")
    chat = mp.session_chat(KEY, settings=settings)
    assert [c.key for c in chat.candidates] == ["groq:m1", "groq:m2"]
    assert all(c.provider.api_key == KEY for c in chat.candidates)
    assert chat.shared.breaker is not mp.resilient(settings=settings).shared.breaker
    assert chat.shared.breaker is not mp.session_chat(KEY, settings=settings).shared.breaker


def test_tracing_is_off_inside_the_block_only(monkeypatch):
    from langsmith.run_helpers import get_tracing_context
    from langsmith.utils import tracing_is_enabled

    monkeypatch.setenv("LANGSMITH_TRACING", "true")
    with mp.use_session_key(KEY):
        assert tracing_is_enabled() is False
    assert get_tracing_context()["enabled"] is None


def test_none_changes_nothing():
    with mp.use_session_key(None):
        assert mp._session_key.get() is None


def _failure(*kinds: ErrorKind) -> AllProvidersFailed:
    c = Candidate(GroqProvider(KEY), "m1")
    return AllProvidersFailed([Notice(c, ErrorInfo(k), None) for k in kinds], [], RuntimeError("x"))


def test_rejected_session_key_only_when_every_attempt_was_refused():
    assert mp.rejected_session_key(_failure(ErrorKind.AUTH, ErrorKind.AUTH))
    assert not mp.rejected_session_key(_failure(ErrorKind.AUTH, ErrorKind.DAILY_LIMIT))
    assert not mp.rejected_session_key(_failure())
    assert not mp.rejected_session_key(RuntimeError("401"))


def test_turn_error_names_the_visitor_key_only_when_one_was_used():
    from app.routers.chat import REJECTED_SESSION_KEY, turn_error

    assert turn_error(_failure(ErrorKind.AUTH), KEY) == REJECTED_SESSION_KEY
    assert turn_error(_failure(ErrorKind.AUTH), None) != REJECTED_SESSION_KEY


# ---------------------------------------------------------------- endpoints

def _seen_key(reply: str):
    """A scripted answer that records which session key was set when the model ran (in a graph worker)."""
    seen = []

    def answer(_messages):
        seen.append(mp._session_key.get())
        return reply
    return answer, seen


def test_stream_runs_on_the_visitor_key_and_never_stores_it(client, make_user, llms, enabled):
    from conftest import route

    router_llm, worker_llm = llms
    answer, seen = _seen_key("Hello!")
    router_llm.script += [route("research_agent"), route("FINISH")]
    worker_llm.script += [answer]
    user = make_user()
    headers = {**user["headers"], SESSION_KEY_HEADER: KEY}
    with client.stream("POST", "/api/v1/chat/stream", json={"message": "hi", "thread_id": "sk1"},
                       headers=headers) as response:
        body = "".join(response.iter_text())
    assert response.status_code == 200 and "Hello!" in body
    assert seen == [KEY]

    graph = client.app.state.graph
    assert KEY not in repr(graph.checkpointer.storage)


def test_daily_quota_is_skipped_with_a_key_and_enforced_without(client, make_user, llms, enabled, monkeypatch):
    from conftest import route

    monkeypatch.setattr(config, "DAILY_MESSAGE_QUOTA", 1)
    router_llm, worker_llm = llms
    user = make_user()
    for n in range(2):
        router_llm.script += [route("research_agent"), route("FINISH")]
        worker_llm.script += [f"answer {n}"]
        r = client.post("/api/v1/chat", json={"message": "hi", "thread_id": "sk2"},
                        headers={**user["headers"], SESSION_KEY_HEADER: KEY})
        assert r.status_code == 200 and r.json()["reply"] == f"answer {n}"
    router_llm.script += [route("research_agent"), route("FINISH")]
    worker_llm.script += ["shared"]
    assert client.post("/api/v1/chat", json={"message": "hi", "thread_id": "sk2"},
                       headers=user["headers"]).status_code == 200
    assert client.post("/api/v1/chat", json={"message": "hi", "thread_id": "sk2"},
                       headers=user["headers"]).status_code == 429


def test_header_is_refused_when_off(client, make_user):
    user = make_user()
    r = client.post("/api/v1/chat", json={"message": "hi"}, headers={**user["headers"], SESSION_KEY_HEADER: KEY})
    assert r.status_code == 400 and KEY not in r.text


def test_usage_reports_the_flag(client, make_user, enabled):
    user = make_user()
    assert client.get("/api/v1/system/usage", headers=user["headers"]).json()["session_keys"] is True
