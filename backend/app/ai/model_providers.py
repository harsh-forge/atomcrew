"""Which providers and models the agents use (SPEC-P0.5a, D-56): config in, `ResilientChat` out.

`app/providers` stays free of app imports (it is published on its own later); this module is the only glue. Every
agent model call goes through `resilient()`: providers in `LLM_PROVIDERS` order, each only when it has its key and a
model, with one process-wide circuit breaker so a provider that is down is skipped by every agent at once.

A visitor of the shared demo may bring their own Groq key for their requests (SPEC-P0.5b, D-30, D-57):
`use_session_key` sets it for the current task only, and `chat()` then answers on that key alone.
"""
from __future__ import annotations

import dataclasses
import logging
from collections.abc import AsyncIterator, Callable, Iterator
from contextlib import contextmanager
from contextvars import ContextVar
from dataclasses import dataclass
from typing import Any

from langchain_core.runnables import Runnable, RunnableConfig

from app.providers import (
    AllProvidersFailed,
    AnthropicProvider,
    Candidate,
    CircuitBreaker,
    ErrorKind,
    GroqProvider,
    Notice,
    OllamaProvider,
    OpenAIProvider,
    ResilientChat,
    notice_message,
)

logger = logging.getLogger(__name__)

JSON_MODE = {"type": "json_object"}


class NoProviderConfigured(RuntimeError):
    """No provider has both a key and a model."""

    def __init__(self) -> None:
        super().__init__("No AI model is configured: set GROQ_API_KEY (or OPENAI_API_KEY + OPENAI_MODEL, "
                         "ANTHROPIC_API_KEY + ANTHROPIC_MODEL, OLLAMA_CHAT_MODEL) and restart.")


@dataclass(frozen=True)
class ProviderSettings:
    order: tuple[str, ...]
    groq_key: str
    groq_model: str
    groq_fallbacks: tuple[str, ...]
    openai_key: str
    openai_model: str
    anthropic_key: str
    anthropic_model: str
    ollama_url: str
    ollama_model: str

    @classmethod
    def from_config(cls) -> ProviderSettings:
        from app.core import config

        return cls(
            order=tuple(config.LLM_PROVIDERS),
            groq_key=config.GROQ_API_KEY or "", groq_model=config.GROQ_MODEL,
            groq_fallbacks=tuple(config.GROQ_FALLBACK_MODELS),
            openai_key=config.OPENAI_API_KEY or "", openai_model=config.OPENAI_MODEL,
            anthropic_key=config.ANTHROPIC_API_KEY or "", anthropic_model=config.ANTHROPIC_MODEL,
            ollama_url=config.OLLAMA_BASE_URL, ollama_model=config.OLLAMA_CHAT_MODEL,
        )


def _groq(s: ProviderSettings) -> list[Candidate]:
    if not (s.groq_key and s.groq_model):
        return []
    provider = GroqProvider(s.groq_key)
    models = [s.groq_model] + [m for m in dict.fromkeys(s.groq_fallbacks) if m != s.groq_model]
    return [Candidate(provider, m) for m in models]


def _openai(s: ProviderSettings) -> list[Candidate]:
    return [Candidate(OpenAIProvider(s.openai_key), s.openai_model)] if s.openai_key and s.openai_model else []


def _anthropic(s: ProviderSettings) -> list[Candidate]:
    if not (s.anthropic_key and s.anthropic_model):
        return []
    return [Candidate(AnthropicProvider(s.anthropic_key), s.anthropic_model)]


def _ollama(s: ProviderSettings) -> list[Candidate]:
    if not s.ollama_model:
        return []
    return [Candidate(OllamaProvider(f"{s.ollama_url.rstrip('/')}/v1"), s.ollama_model)]


_BUILDERS: dict[str, Callable[[ProviderSettings], list[Candidate]]] = {
    "groq": _groq, "openai": _openai, "anthropic": _anthropic, "ollama": _ollama,
}


def candidates(settings: ProviderSettings, *, json_mode: bool = False) -> list[Candidate]:
    """Usable candidates in the configured order; `json_mode` keeps only providers that support it."""
    found: list[Candidate] = []
    for name in settings.order:
        build = _BUILDERS.get(name)
        if build is None:
            logger.warning("LLM_PROVIDERS: unknown provider %r ignored (known: %s)", name, ", ".join(_BUILDERS))
            continue
        found += build(settings)
    return [c for c in found if c.provider.supports_json_mode] if json_mode else found


def available(settings: ProviderSettings | None = None, *, json_mode: bool = False) -> bool:
    """True when at least one provider can answer (the app starts without one; chat then answers 503)."""
    return bool(candidates(settings or ProviderSettings.from_config(), json_mode=json_mode))


_breaker = CircuitBreaker()


def _log_notice(notice: Notice) -> None:
    logger.warning("Model hand-over: %s", notice_message(notice))


def _resilient_over(found: list[Candidate], breaker: CircuitBreaker, *, json_mode: bool) -> ResilientChat:
    chat = ResilientChat(found, breaker=breaker, on_notice=_log_notice)
    return chat.bind(response_format=JSON_MODE) if json_mode else chat


def resilient(*, json_mode: bool = False, settings: ProviderSettings | None = None) -> ResilientChat:
    """The server's chat model. Raises `NoProviderConfigured` when nothing can answer."""
    found = candidates(settings or ProviderSettings.from_config(), json_mode=json_mode)
    if not found:
        raise NoProviderConfigured()
    return _resilient_over(found, _breaker, json_mode=json_mode)


# ---------------------------------------------------------------- session-only key (SPEC-P0.5b)

# Per task: asyncio copies it into each task, and LangChain's executor into the worker threads of a graph run.
# Never put in RunnableConfig, so it can never reach a checkpoint.
_session_key: ContextVar[str | None] = ContextVar("session_groq_key", default=None)


@contextmanager
def use_session_key(key: str | None) -> Iterator[None]:
    """Runs the block's model calls on the visitor's Groq key, with LangSmith tracing off (D-19). `None` changes
    nothing, so callers need no branch."""
    if key is None:
        yield
        return
    import langsmith

    token = _session_key.set(key)
    try:
        with langsmith.tracing_context(enabled=False):
            yield
    finally:
        _session_key.reset(token)


def session_chat(key: str, *, json_mode: bool = False, settings: ProviderSettings | None = None) -> ResilientChat:
    """The visitor's key only (GROQ_MODEL + fallbacks), with its own breaker: a bad or exhausted personal key must
    not open the breaker that every other visitor shares."""
    base = settings or ProviderSettings.from_config()
    found = candidates(dataclasses.replace(base, order=("groq",), groq_key=key), json_mode=json_mode)
    if not found:
        raise NoProviderConfigured()
    return _resilient_over(found, CircuitBreaker(), json_mode=json_mode)


Derivation = Callable[[Runnable], Runnable]


class SessionAwareChat(Runnable):
    """The server chat, or, inside `use_session_key`, a per-call chat on the visitor's key. Bindings (tools, JSON
    mode, structured output) are recorded at graph build time and replayed on the per-call chat."""

    def __init__(self, server: Runnable, *, json_mode: bool, derivations: tuple[Derivation, ...] = ()):
        self.server = server
        self.json_mode = json_mode
        self.derivations = derivations

    def _derive(self, fn: Derivation) -> SessionAwareChat:
        return SessionAwareChat(fn(self.server), json_mode=self.json_mode, derivations=(*self.derivations, fn))

    def bind_tools(self, tools: Any, **kwargs: Any) -> SessionAwareChat:
        return self._derive(lambda r: r.bind_tools(tools, **kwargs))

    def bind(self, **kwargs: Any) -> SessionAwareChat:
        return self._derive(lambda r: r.bind(**kwargs))

    def with_structured_output(self, schema: Any, **kwargs: Any) -> SessionAwareChat:
        return self._derive(lambda r: r.with_structured_output(schema, **kwargs))

    def target(self) -> Runnable:
        key = _session_key.get()
        if key is None:
            return self.server
        chat: Runnable = session_chat(key, json_mode=self.json_mode)
        for fn in self.derivations:
            chat = fn(chat)
        return chat

    def invoke(self, input: Any, config: RunnableConfig | None = None, **kwargs: Any) -> Any:
        return self.target().invoke(input, config, **kwargs)

    async def ainvoke(self, input: Any, config: RunnableConfig | None = None, **kwargs: Any) -> Any:
        return await self.target().ainvoke(input, config, **kwargs)

    def stream(self, input: Any, config: RunnableConfig | None = None, **kwargs: Any) -> Iterator[Any]:
        yield from self.target().stream(input, config, **kwargs)

    async def astream(self, input: Any, config: RunnableConfig | None = None, **kwargs: Any) -> AsyncIterator[Any]:
        async for chunk in self.target().astream(input, config, **kwargs):
            yield chunk


def chat(*, json_mode: bool = False) -> SessionAwareChat:
    """The chat model every agent call uses (server key, or the visitor's inside `use_session_key`)."""
    return SessionAwareChat(resilient(json_mode=json_mode), json_mode=json_mode)


def rejected_session_key(error: BaseException) -> bool:
    """Every candidate refused the key (401): with a session key that means the visitor's key is wrong."""
    return (isinstance(error, AllProvidersFailed) and bool(error.notices)
            and all(n.info.kind is ErrorKind.AUTH for n in error.notices))
