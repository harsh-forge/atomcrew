"""The first filename scan of a new install runs in a short-lived child process (P4.5c).

Scanning every fixed drive grows the heap by ~150 MB, and Windows keeps that memory committed to the process after the
scan, so an in-process first scan left the sidecar at ~270 MB until its next restart (docs/DESKTOP.md "Idle memory").
A child that exits hands it all back. The child is this same program, `atomcrew search-scan <search.db>` (frozen:
`atomcrewd search-scan …`, it has no `-m`); it imports only `app.search`, scans, prints one JSON line and exits.

While the child runs, the parent holds its own index's scan lock (`FileIndex.exclusive`), so the live watcher and the
rescan job see ScanBusy and retry later, as they did during an in-process scan. Closing the child's stdin (the parent
stopping, or dying) makes it stop after the current folder; one that does not stop within the grace time is killed,
which SQLite survives (the open batch rolls back, the next rescan picks up the rest).
"""
from __future__ import annotations

import json
import logging
import os
import subprocess
import sys
import threading
from collections.abc import Callable, Sequence
from dataclasses import asdict, dataclass
from pathlib import Path
from typing import IO, Protocol

from app.extensions.core_runtime import CoreRuntime
from app.search import FileIndex, ScanReport

logger = logging.getLogger(__name__)

SEARCH_SCAN_COMMAND = "search-scan"
STOP_GRACE_S = 15.0  # the scan stops after its current folder; a huge folder can take a few seconds
CANCEL_POLL_S = 0.2
_NO_WINDOW = getattr(subprocess, "CREATE_NO_WINDOW", 0)  # Windows: no console window flashes up


@dataclass(frozen=True, slots=True)
class ScanSummary:
    """What the first scan reports back (and logs), whichever process ran it."""

    files_seen: int
    errors: int
    elapsed: float
    cancelled: bool

    @classmethod
    def of(cls, report: ScanReport) -> ScanSummary:
        return cls(report.files_seen, report.errors, report.elapsed, report.cancelled)


def scan_in_process(index: FileIndex, cancel: threading.Event) -> ScanSummary:
    """The same scan inside this process (tests; where a child process cannot run)."""
    return ScanSummary.of(index.scan(cancel=cancel))


class ChildScanFailed(RuntimeError):
    """The scan process could not start, failed, or printed no summary."""


class Process(Protocol):
    stdin: IO[bytes] | None
    stdout: IO[bytes] | None

    def poll(self) -> int | None: ...
    def wait(self, timeout: float | None = None) -> int: ...
    def kill(self) -> None: ...


def scan_command(db_path: Path, runtime: CoreRuntime | None = None) -> list[str]:
    runtime = runtime or CoreRuntime.current()
    if runtime.frozen:
        return [str(runtime.executable), SEARCH_SCAN_COMMAND, str(db_path)]
    return [str(runtime.executable), "-m", "app.cli", SEARCH_SCAN_COMMAND, str(db_path)]


@dataclass(frozen=True, slots=True)
class ChildScan:
    """Runs `FileIndex.scan()` of `db_path` in a child process. Blocking: call it from a worker thread."""

    db_path: Path
    runtime: CoreRuntime | None = None
    spawn: Callable[..., Process] = subprocess.Popen
    stop_grace_s: float = STOP_GRACE_S

    def __call__(self, index: FileIndex, cancel: threading.Event) -> ScanSummary:
        runtime = self.runtime or CoreRuntime.current()
        with index.exclusive():
            process = self._start(scan_command(self.db_path, runtime), runtime)
            stopper = threading.Thread(target=self._stop_on_cancel, args=(process, cancel), daemon=True,
                                       name="search-scan-stop")
            stopper.start()
            output = process.stdout.read() if process.stdout else b""  # until the child exits
            code = process.wait()
            stopper.join()
        if code != 0:
            raise ChildScanFailed(f"the scan process exited with code {code}")
        return _parse_summary(output)

    def _start(self, command: Sequence[str], runtime: CoreRuntime) -> Process:
        try:
            # stderr is inherited: the child's warnings land in the sidecar's log
            return self.spawn(command, stdin=subprocess.PIPE, stdout=subprocess.PIPE, cwd=runtime.import_root,
                              creationflags=_NO_WINDOW)
        except OSError as e:
            raise ChildScanFailed(f"cannot start the scan process: {e}") from e

    def _stop_on_cancel(self, process: Process, cancel: threading.Event) -> None:
        while not cancel.wait(CANCEL_POLL_S):
            if process.poll() is not None:
                return
        if process.stdin is not None:
            process.stdin.close()  # the child's cue to stop after the current folder
        try:
            process.wait(self.stop_grace_s)
        except subprocess.TimeoutExpired:
            logger.warning("filename index: the scan process did not stop in %.0f s; killing it", self.stop_grace_s)
            process.kill()


def _parse_summary(output: bytes) -> ScanSummary:
    lines = output.decode("utf-8", errors="replace").strip().splitlines()
    try:
        return ScanSummary(**json.loads(lines[-1]))
    except (IndexError, ValueError, TypeError) as e:
        raise ChildScanFailed(f"the scan process printed no summary: {output[-200:]!r}") from e


def run_child(db_path: str, stdin: IO[bytes] | None = None, stdout: IO[str] | None = None) -> int:
    """`atomcrew search-scan <db>`: scans every root of the index, stops early when stdin closes, prints a summary."""
    stdin = stdin if stdin is not None else sys.stdin.buffer
    stdout = stdout if stdout is not None else sys.stdout
    cancel = threading.Event()
    threading.Thread(target=_cancel_on_eof, args=(stdin.fileno(), cancel), daemon=True,
                     name="search-scan-parent").start()
    index = FileIndex(os.fspath(db_path))
    try:
        report = index.scan(cancel=cancel)
    finally:
        index.close()
    stdout.write(json.dumps(asdict(ScanSummary.of(report))) + "\n")
    stdout.flush()
    return 0


def _cancel_on_eof(fd: int, cancel: threading.Event) -> None:
    # os.read on the descriptor, not stdin.read: a daemon thread blocked inside the buffered reader holds its lock,
    # and Python aborts at shutdown ("could not acquire lock for <stdin>"), crashing the child after a good scan.
    try:
        while os.read(fd, 4096):
            pass
    except OSError:  # closed under us
        pass
    cancel.set()
