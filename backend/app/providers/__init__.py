"""LLM providers behind one interface, with fallback, backoff and a circuit breaker (vision §4.3, D-17).

Wired into the agents by `app/ai/model_providers.py` (SPEC-P0.5a, D-56); this package imports nothing from `app`.
"""
from .anthropic import AnthropicProvider
from .base import (
    AllProvidersFailed,
    Candidate,
    CircuitBreaker,
    ErrorInfo,
    ErrorKind,
    Notice,
    Provider,
    ResilientChat,
)
from .groq import GroqProvider
from .messages import exhausted_message, notice_message
from .ollama import OllamaProvider
from .openai import OpenAIProvider
from .openai_compat import OpenAICompatProvider

__all__ = [
    "AllProvidersFailed", "AnthropicProvider", "Candidate", "CircuitBreaker", "ErrorInfo", "ErrorKind", "GroqProvider", "Notice",
    "OllamaProvider", "OpenAICompatProvider", "OpenAIProvider", "Provider", "ResilientChat", "exhausted_message", "notice_message",
]
