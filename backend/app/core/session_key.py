"""The visitor's own Groq key on the shared demo (SPEC-P0.5b, D-30, D-59): one header, validated here.

The key arrives with each chat request in `X-Groq-Session-Key`, is used for that request only and is never stored,
logged or echoed back: error messages describe the problem without repeating the value.
"""
from __future__ import annotations

import re

from fastapi import Header, HTTPException

from app.core import config

SESSION_KEY_HEADER = "X-Groq-Session-Key"
# Groq keys are `gsk_` + letters/digits; the bounds only keep junk and huge values out
_GROQ_KEY_RE = re.compile(r"gsk_[A-Za-z0-9_-]{20,200}")

FEATURE_OFF = "This server does not accept personal keys."
BAD_KEY = "That does not look like a Groq key (it starts with gsk_)."


def validate_session_key(value: str | None, *, enabled: bool) -> str | None:
    """`None` when no key came; the key when it is usable; 400 otherwise."""
    if value is None:
        return None
    if not enabled:
        raise HTTPException(status_code=400, detail=FEATURE_OFF)
    key = value.strip()
    if not _GROQ_KEY_RE.fullmatch(key):
        raise HTTPException(status_code=400, detail=BAD_KEY)
    return key


async def session_groq_key(
    x_groq_session_key: str | None = Header(None, alias=SESSION_KEY_HEADER),
) -> str | None:
    """FastAPI dependency (cached per request, so the quota check and the endpoint share one validation)."""
    return validate_session_key(x_groq_session_key, enabled=config.SESSION_KEYS_ENABLED)
