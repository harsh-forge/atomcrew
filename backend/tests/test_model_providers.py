"""Which providers and models the agents use (SPEC-P0.5a): config in, `ResilientChat` candidates out."""
from __future__ import annotations

import dataclasses

import pytest

from app.ai import model_providers as mp
from app.providers import AnthropicProvider, GroqProvider, OllamaProvider, OpenAIProvider, ResilientChat

BASE = mp.ProviderSettings(
    order=("groq", "openai", "anthropic", "ollama"),
    groq_key="gk", groq_model="qwen/qwen3.8-27b", groq_fallbacks=("openai/gpt-oss-20b",),
    openai_key="ok", openai_model="gpt-test",
    anthropic_key="ak", anthropic_model="claude-test",
    ollama_url="http://127.0.0.1:11434", ollama_model="llama-test",
)


def keys(found):
    return [c.key for c in found]


def test_order_and_groq_fallbacks_become_candidates():
    assert keys(mp.candidates(BASE)) == ["groq:qwen/qwen3.8-27b", "groq:openai/gpt-oss-20b", "openai:gpt-test",
                                        "anthropic:claude-test", "ollama:llama-test"]


def test_the_order_comes_from_config():
    s = dataclasses.replace(BASE, order=("ollama", "groq"))
    assert keys(mp.candidates(s))[:2] == ["ollama:llama-test", "groq:qwen/qwen3.8-27b"]


@pytest.mark.parametrize("field, missing", [
    ("groq_key", "groq:"), ("openai_key", "openai:"), ("openai_model", "openai:"), ("anthropic_key", "anthropic:"),
    ("anthropic_model", "anthropic:"), ("ollama_model", "ollama:"),
])
def test_a_provider_needs_its_key_and_a_model(field, missing):
    found = keys(mp.candidates(dataclasses.replace(BASE, **{field: ""})))
    assert not any(k.startswith(missing) for k in found) and found


def test_unknown_provider_names_are_ignored(caplog):
    s = dataclasses.replace(BASE, order=("groq", "mystery"))
    assert keys(mp.candidates(s)) == ["groq:qwen/qwen3.8-27b", "groq:openai/gpt-oss-20b"]
    assert "mystery" in caplog.text


def test_duplicate_groq_fallback_of_the_primary_is_dropped():
    s = dataclasses.replace(BASE, order=("groq",), groq_fallbacks=("qwen/qwen3.8-27b", "openai/gpt-oss-20b"))
    assert keys(mp.candidates(s)) == ["groq:qwen/qwen3.8-27b", "groq:openai/gpt-oss-20b"]


def test_json_mode_skips_providers_without_it():
    found = mp.candidates(BASE, json_mode=True)
    assert all(c.provider.supports_json_mode for c in found)
    assert "anthropic:claude-test" not in keys(found) and "openai:gpt-test" in keys(found)


def test_providers_are_built_with_their_settings():
    found = {c.provider.name: c.provider for c in mp.candidates(BASE)}
    assert isinstance(found["groq"], GroqProvider) and found["groq"].api_key == "gk"
    assert isinstance(found["openai"], OpenAIProvider) and found["openai"].api_key == "ok"
    assert isinstance(found["anthropic"], AnthropicProvider) and found["anthropic"].api_key == "ak"
    assert isinstance(found["ollama"], OllamaProvider) and found["ollama"].base_url == "http://127.0.0.1:11434/v1"


def test_nothing_configured_is_a_clear_error():
    empty = dataclasses.replace(BASE, groq_key="", openai_key="", anthropic_key="", ollama_model="")
    assert not mp.available(empty)
    with pytest.raises(mp.NoProviderConfigured, match="GROQ_API_KEY"):
        mp.resilient(settings=empty)


def test_resilient_chat_shares_one_breaker():
    first, second = mp.resilient(settings=BASE), mp.resilient(settings=BASE)
    assert isinstance(first, ResilientChat) and first.shared.breaker is second.shared.breaker


def test_settings_come_from_config(monkeypatch):
    from app.core import config

    monkeypatch.setattr(config, "LLM_PROVIDERS", ["groq"])
    monkeypatch.setattr(config, "GROQ_API_KEY", "from-config")
    monkeypatch.setattr(config, "GROQ_FALLBACK_MODELS", [])
    s = mp.ProviderSettings.from_config()
    assert s.order == ("groq",) and s.groq_key == "from-config" and s.groq_fallbacks == ()
    assert keys(mp.candidates(s)) == [f"groq:{config.GROQ_MODEL}"]


def test_available_in_json_mode_needs_a_json_capable_provider():
    only_anthropic = dataclasses.replace(BASE, order=("anthropic",))
    assert mp.available(only_anthropic) is True
    assert mp.available(only_anthropic, json_mode=True) is False
    assert mp.available(dataclasses.replace(BASE, order=())) is False


def test_all_providers_failed_has_its_own_chat_message():
    from app.providers import AllProvidersFailed
    from app.routers.chat import friendly_error

    # The exhausted message may mention a rate limit; the user must still get the "every provider failed" text.
    error = AllProvidersFailed([], [], RuntimeError("Rate limit reached"))
    assert "No AI model could answer" in friendly_error(error)
