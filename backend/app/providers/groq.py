"""Groq: a thin wrapper on the OpenAI-compatible provider (Groq's base URL + Groq's limit errors).

The chat model is still `ChatGroq`, the client the agents use today, so switching to this provider does not change
how requests are built (tool calls, reasoning fields). Only error handling comes from the provider layer."""
from __future__ import annotations

import re
from typing import Any

from langchain_core.language_models import BaseChatModel

from .base import ErrorInfo, ErrorKind, classify_common, retry_after_from, status_code_of
from .openai_compat import OpenAICompatProvider

GROQ_BASE_URL = "https://api.groq.com/openai/v1"

# "Rate limit reached for model `x` in organization `y` service tier `on_demand` on tokens per day (TPD): ..."
_LIMIT_RE = re.compile(r"on ((?:tokens|requests) per (?:minute|day)) \((TPM|RPM|TPD|RPD)\)", re.IGNORECASE)
# Groq checks the model's tool call against the request's tools and answers 400 when the name is garbled or a required
# argument is missing. The model wrote it; a new attempt usually succeeds (SPEC-P0.5a).
_TOOL_CALL_REJECTED = ("tool_use_failed", "tool call validation failed")


class GroqProvider(OpenAICompatProvider):
    name = "groq"
    label = "Groq"

    def __init__(self, api_key: str | None, *, base_url: str = GROQ_BASE_URL, timeout: float = 60.0,
                 temperature: float = 0.0):
        super().__init__(base_url, api_key, timeout=timeout, temperature=temperature)

    def chat_model(self, model: str, **overrides: Any) -> BaseChatModel:
        from langchain_groq import ChatGroq

        params: dict[str, Any] = dict(model=model, api_key=self.api_key, max_retries=0,
                                      timeout=self.timeout, temperature=self.temperature)
        params.update(overrides)
        return ChatGroq(**params)

    def classify(self, exc: BaseException) -> ErrorInfo:
        text = str(exc)
        if status_code_of(exc) == 429:
            m = _LIMIT_RE.search(text)
            if m:
                limit = f"{m.group(1).lower()} ({m.group(2).upper()})"
                daily = m.group(2).upper() in ("TPD", "RPD")
                return ErrorInfo(ErrorKind.DAILY_LIMIT if daily else ErrorKind.TRANSIENT, retry_after_from(exc), limit)
        # 400 on a plain call; while streaming, the same rejection arrives as an APIError with no status (p05a eval)
        if status_code_of(exc) in (400, None) and any(marker in text for marker in _TOOL_CALL_REJECTED):
            return ErrorInfo(ErrorKind.TOOL_CALL)
        if "model_decommissioned" in text or "decommissioned" in text.lower():
            return ErrorInfo(ErrorKind.UNAVAILABLE)  # a retired model never comes back
        return classify_common(exc)
