"""Which providers and models the agents use (SPEC-P0.5a, D-56): config in, `ResilientChat` out.

`app/providers` stays free of app imports (it is published on its own later); this module is the only glue. Every
agent model call goes through `resilient()`: providers in `LLM_PROVIDERS` order, each only when it has its key and a
model, with one process-wide circuit breaker so a provider that is down is skipped by every agent at once.
"""
from __future__ import annotations

import logging
from collections.abc import Callable
from dataclasses import dataclass

from app.providers import (
    AnthropicProvider,
    Candidate,
    CircuitBreaker,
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


def resilient(*, json_mode: bool = False, settings: ProviderSettings | None = None) -> ResilientChat:
    """The chat model every agent call uses. Raises `NoProviderConfigured` when nothing can answer."""
    found = candidates(settings or ProviderSettings.from_config(), json_mode=json_mode)
    if not found:
        raise NoProviderConfigured()
    chat = ResilientChat(found, breaker=_breaker, on_notice=_log_notice)
    return chat.bind(response_format=JSON_MODE) if json_mode else chat
