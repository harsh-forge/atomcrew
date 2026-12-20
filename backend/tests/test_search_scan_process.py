"""P4.5c: the first filename scan runs in a child process (`atomcrew search-scan`), so its memory goes back to the OS."""
from __future__ import annotations

import io
import json
import os
import subprocess
import sys
import threading
from pathlib import Path

import pytest

from app.cli import build_parser
from app.core.search_scan_process import (
    SEARCH_SCAN_COMMAND,
    ChildScan,
    ChildScanFailed,
    ScanSummary,
    run_child,
    scan_command,
)
from app.extensions.core_runtime import CoreRuntime
from app.search import FileIndex, ScanBusy

SUMMARY = json.dumps({"files_seen": 3, "errors": 0, "elapsed": 0.1, "cancelled": False}).encode() + b"\n"


@pytest.fixture
def index(tmp_path):
    folder = tmp_path / "files"
    (folder / "sub").mkdir(parents=True)
    for name in ("a.txt", "b.pdf", "sub/c.md"):
        (folder / name).write_text("x", encoding="utf-8")
    idx = FileIndex(tmp_path / "search.db")
    idx.add_root(folder)
    yield idx
    idx.close()


class FakeProcess:
    """A child that prints `output` and exits once `release` is set (or when stdin closes, if it obeys)."""

    def __init__(self, output: bytes = SUMMARY, code: int = 0, *, obeys_stdin: bool = True) -> None:
        self.release = threading.Event()
        self.started = threading.Event()
        self.killed = False
        self._output, self._code, self._obeys = output, code, obeys_stdin
        self.stdin = _Stdin(self)
        self.stdout = _Stdout(self)

    def poll(self) -> int | None:
        return self._code if self.release.is_set() else None

    def wait(self, timeout: float | None = None) -> int:
        if not self.release.wait(timeout):
            raise subprocess.TimeoutExpired("scan", timeout)
        return self._code

    def kill(self) -> None:
        self.killed = True
        self.release.set()


class _Stdin:
    def __init__(self, process: FakeProcess) -> None:
        self._process, self.closed = process, False

    def close(self) -> None:
        self.closed = True
        if self._process._obeys:
            self._process.release.set()


class _Stdout:
    def __init__(self, process: FakeProcess) -> None:
        self._process = process

    def read(self) -> bytes:
        self._process.started.set()
        self._process.release.wait()
        return self._process._output


def _runner(process: FakeProcess, tmp_path: Path, **kwargs) -> ChildScan:
    runtime = CoreRuntime(Path(sys.executable), False, tmp_path)
    return ChildScan(tmp_path / "search.db", runtime, spawn=lambda *a, **k: process, **kwargs)


def test_command_is_the_cli_from_a_checkout_and_the_sidecar_when_frozen(tmp_path):
    db = tmp_path / "search.db"
    checkout = CoreRuntime(Path("/py/python"), False, tmp_path)
    frozen = CoreRuntime(Path("/app/atomcrewd.exe"), True, None)
    assert scan_command(db, checkout) == [str(Path("/py/python")), "-m", "app.cli", SEARCH_SCAN_COMMAND, str(db)]
    assert scan_command(db, frozen) == [str(Path("/app/atomcrewd.exe")), SEARCH_SCAN_COMMAND, str(db)]
    assert build_parser().parse_args([SEARCH_SCAN_COMMAND, str(db)]).db == str(db)


def test_child_scans_the_index_and_prints_a_summary(index, tmp_path):
    read_end, write_end = os.pipe()  # an open stdin: the parent is still there
    out = io.StringIO()
    with os.fdopen(read_end, "rb") as stdin:
        try:
            assert run_child(str(tmp_path / "search.db"), stdin, out) == 0
        finally:
            os.close(write_end)  # first: on Windows, closing a pipe end another thread is reading blocks
    summary = ScanSummary(**json.loads(out.getvalue()))
    assert summary.files_seen == 4 and not summary.cancelled  # 3 files and the folder `sub`
    assert index.stats().files == 3


def test_real_child_process_fills_the_parents_index(index, tmp_path):
    summary = ChildScan(tmp_path / "search.db")(index, threading.Event())
    assert summary.files_seen == 4 and not summary.cancelled
    assert [r.path for r in index.query("c.md")] == [str(tmp_path / "files" / "sub" / "c.md")]


def test_parent_holds_the_scan_lock_while_the_child_runs(index, tmp_path):
    process = FakeProcess()
    runner = _runner(process, tmp_path)
    worker = threading.Thread(target=runner, args=(index, threading.Event()))
    worker.start()
    assert process.started.wait(5)
    with pytest.raises(ScanBusy):  # the live watcher's writes wait for the child, as during an in-process scan
        index.apply([])
    process.release.set()
    worker.join(5)
    index.apply([])  # released afterwards


def test_cancel_closes_stdin_so_the_child_stops(index, tmp_path):
    process = FakeProcess()
    cancel = threading.Event()
    cancel.set()
    assert _runner(process, tmp_path)(index, cancel).files_seen == 3
    assert process.stdin.closed and not process.killed


def test_a_child_that_ignores_stdin_is_killed_after_the_grace_time(index, tmp_path):
    process = FakeProcess(obeys_stdin=False)
    cancel = threading.Event()
    cancel.set()
    _runner(process, tmp_path, stop_grace_s=0.05)(index, cancel)
    assert process.killed


@pytest.mark.parametrize("process, message", [
    (FakeProcess(code=3), "exited with code 3"),
    (FakeProcess(output=b"Traceback ...\n"), "printed no summary"),
])
def test_a_failed_child_is_reported(index, tmp_path, process, message):
    process.release.set()
    with pytest.raises(ChildScanFailed, match=message):
        _runner(process, tmp_path)(index, threading.Event())
    index.apply([])  # the lock is released after a failure too


def test_a_child_that_cannot_start_is_reported(index, tmp_path):
    def refuse(*_args, **_kwargs):
        raise FileNotFoundError("no such program")

    runner = ChildScan(tmp_path / "search.db", CoreRuntime(Path("missing"), True, None), spawn=refuse)
    with pytest.raises(ChildScanFailed, match="cannot start"):
        runner(index, threading.Event())
    index.apply([])
