"""Data left under an older product name (P7.4b, SPEC-P7.4 step 3): AgentOS became AtomCrew.

The first start under the new name moves `~/.<old name>/` to `~/.<new name>/` and renames its SQLite database, so an
existing install keeps its settings, index and history. Keychain entries are adopted one by one when they are read
(`Platform.get_secret`). Dependency-free apart from `brand`: `Platform.home_dir()` calls it before anything else.
"""
from __future__ import annotations

import logging
from collections.abc import Iterable
from pathlib import Path

from app.core import brand

logger = logging.getLogger(__name__)

DB_SUFFIXES = (".db", ".db-wal", ".db-shm")  # SQLite keeps its write-ahead log next to the database
_warned: set[Path] = set()


def legacy_homes(parent: Path) -> list[Path]:
    return [parent / f".{name}" for name in brand.LEGACY_NAMES]


def adopt_home(home: Path, old_homes: Iterable[Path]) -> Path:
    """The folder to use: `home` when it exists or nothing older does; otherwise the first old folder, moved to
    `home`. When the move fails (an old copy of the app still has files open), the old folder is used as it is for
    this run, and the move is tried again on the next start."""
    if home.exists():
        return home
    old = next((p for p in old_homes if p.is_dir()), None)
    if old is None:
        return home
    try:
        old.rename(home)
    except OSError as e:
        if old not in _warned:
            _warned.add(old)
            logger.warning("Could not move %s to %s (%s); using the old folder until the next start", old, home, e)
        return old
    rename_database(home / "data")
    logger.info("Moved %s to %s (product renamed to %s)", old, home, brand.DISPLAY_NAME)
    return home


def rename_database(data_dir: Path) -> None:
    """`<old name>.db` (and its -wal / -shm files) -> `<NAME>.db`, unless a database with the new name exists."""
    if (data_dir / f"{brand.NAME}.db").exists():
        return
    for name in brand.LEGACY_NAMES:
        if not (data_dir / f"{name}.db").exists():
            continue
        for suffix in DB_SUFFIXES:
            source = data_dir / f"{name}{suffix}"
            if source.exists():
                source.rename(data_dir / f"{brand.NAME}{suffix}")
        return


def database_file(data_dir: Path) -> Path:
    """`<NAME>.db`; an old-name database only while the old folder could not be moved yet (see `adopt_home`)."""
    current = data_dir / f"{brand.NAME}.db"
    if current.exists():
        return current
    return next((p for p in (data_dir / f"{n}.db" for n in brand.LEGACY_NAMES) if p.exists()), current)
