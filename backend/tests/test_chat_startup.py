"""Desktop readiness while the AI graph warms up (SPEC-P7.4c)."""
from __future__ import annotations

import asyncio
import time
from threading import Event

import httpx
import pytest
from fastapi import FastAPI, HTTPException
from starlette.requests import Request

from app import main
from app.routers.chat import get_graph


@pytest.fixture
def anyio_backend() -> str:
    return "asyncio"


@pytest.fixture
def app(monkeypatch: pytest.MonkeyPatch) -> FastAPI:
    monkeypatch.setattr(main.config, "DESKTOP", True)
    monkeypatch.setattr(main.config, "SCHEDULER_ENABLED", False)
    monkeypatch.setattr(main.config, "EXTENSIONS_ENABLED", False)
    monkeypatch.setattr(main, "_warm_app_catalog", lambda: None)
    monkeypatch.setattr(main, "_app_jobs", lambda *_: ())
    return main.app


@pytest.mark.anyio
async def test_desktop_can_answer_health_while_chat_waits_for_one_build(
    app: FastAPI, monkeypatch: pytest.MonkeyPatch,
) -> None:
    started, release, finished = Event(), Event(), Event()
    graph = object()
    calls = []

    def build(*args: object) -> object:
        calls.append(args)
        started.set()
        release.wait(timeout=5)
        finished.set()
        return graph

    monkeypatch.setattr(main, "_build_graph", build)
    request = Request({"type": "http", "app": app})

    async with main.lifespan(app):
        try:
            assert await asyncio.to_thread(started.wait, 5)
            async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://localhost") as client:
                assert (await client.get("/health")).status_code == 200
            assert not finished.is_set()
            cancelled = asyncio.create_task(get_graph(request))
            waiting = asyncio.create_task(get_graph(request))
            await asyncio.sleep(0)
            assert not cancelled.done()
            assert not waiting.done()
            cancelled.cancel()
            with pytest.raises(asyncio.CancelledError):
                await cancelled
        finally:
            release.set()
        assert await waiting is graph
        assert app.state.graph is graph  # system status reads app.state.graph directly
        assert len(calls) == 1


@pytest.mark.anyio
async def test_server_still_waits_for_graph_at_startup(app: FastAPI, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(main.config, "DESKTOP", False)
    graph = object()
    build_delay = 0.2

    def build(*_: object) -> object:
        time.sleep(build_delay)
        return graph

    monkeypatch.setattr(main, "_build_graph", build)
    started = time.perf_counter()
    async with main.lifespan(app):
        assert time.perf_counter() - started >= build_delay
        assert await get_graph(Request({"type": "http", "app": app})) is graph


@pytest.mark.anyio
async def test_failed_desktop_graph_preserves_unavailable_response(app: FastAPI, monkeypatch: pytest.MonkeyPatch) -> None:
    from app.ai import model_providers
    from app.ai.agents import supervisor

    def build(**_: object) -> None:
        raise RuntimeError("test initialization failure")

    monkeypatch.setattr(model_providers, "available", lambda: True)
    monkeypatch.setattr(supervisor, "build_supervisor_graph", build)
    async with main.lifespan(app):
        with pytest.raises(HTTPException, match="The agent engine failed to start") as failure:
            await get_graph(Request({"type": "http", "app": app}))
        assert failure.value.status_code == 503
