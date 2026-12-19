"""AgentOS -> AtomCrew (P7.4b): an existing install keeps its folder, database, keychain entries and shell data."""
from pathlib import Path

import keyring
import pytest
from keyring.backend import KeyringBackend
from keyring.errors import PasswordDeleteError

from app import wipe
from app.core import brand
from app.platform import legacy
from app.platform.base import Platform
from app.platform.windows import WindowsPlatform


class MemoryKeyring(KeyringBackend):
    priority = 1

    def __init__(self):
        super().__init__()
        self.store = {}

    def get_password(self, service, username):
        return self.store.get((service, username))

    def set_password(self, service, username, password):
        self.store[(service, username)] = password

    def delete_password(self, service, username):
        if self.store.pop((service, username), None) is None:
            raise PasswordDeleteError("missing")


@pytest.fixture
def memory_keyring():
    previous = keyring.get_keyring()
    backend = MemoryKeyring()
    keyring.set_keyring(backend)
    yield backend
    keyring.set_keyring(previous)


def old_install(root: Path) -> Path:
    data = root / ".agentos" / "data"
    data.mkdir(parents=True)
    for suffix in legacy.DB_SUFFIXES:
        (data / f"agentos{suffix}").write_bytes(suffix.encode())
    (data / "search.db").write_bytes(b"index")
    (root / ".agentos" / "config.toml").write_text("x = 1\n", encoding="utf-8")
    return root / ".agentos"


def test_first_start_moves_the_old_folder_and_renames_the_database(tmp_path, monkeypatch):
    old_install(tmp_path)
    monkeypatch.setattr(Path, "home", lambda: tmp_path)
    p = Platform()
    assert p.home_dir() == tmp_path / ".atomcrew" and not (tmp_path / ".agentos").exists()
    data = tmp_path / ".atomcrew" / "data"
    assert sorted(f.name for f in data.iterdir()) == ["atomcrew.db", "atomcrew.db-shm", "atomcrew.db-wal", "search.db"]
    assert (data / "atomcrew.db-wal").read_bytes() == b".db-wal"  # each file keeps its own content
    assert p.config_file().read_text(encoding="utf-8") == "x = 1\n"
    assert p.database_file() == data / "atomcrew.db"


def test_a_new_folder_wins_and_the_old_one_is_left_alone(tmp_path, monkeypatch):
    old_install(tmp_path)
    (tmp_path / ".atomcrew").mkdir()
    monkeypatch.setattr(Path, "home", lambda: tmp_path)
    assert Platform().home_dir() == tmp_path / ".atomcrew"
    assert (tmp_path / ".agentos" / "data" / "agentos.db").exists()


def test_a_fresh_install_just_uses_the_new_name(tmp_path, monkeypatch):
    monkeypatch.setattr(Path, "home", lambda: tmp_path)
    p = Platform()
    assert p.ensure_dirs() == tmp_path / ".atomcrew" / "data"
    assert p.database_file() == tmp_path / ".atomcrew" / "data" / "atomcrew.db"


def test_a_locked_old_folder_is_used_in_place_until_the_next_start(tmp_path, monkeypatch, caplog):
    old = old_install(tmp_path)

    def locked(self, target):
        raise PermissionError("in use")

    monkeypatch.setattr(Path, "rename", locked)
    assert legacy.adopt_home(tmp_path / ".atomcrew", [old]) == old
    assert legacy.adopt_home(tmp_path / ".atomcrew", [old]) == old
    assert sum("Could not move" in r.message for r in caplog.records) <= 1  # warned once, not on every call
    assert legacy.database_file(old / "data") == old / "data" / "agentos.db"
    assert not (tmp_path / ".atomcrew").exists()


def test_an_existing_new_database_is_never_overwritten(tmp_path):
    (tmp_path / "agentos.db").write_bytes(b"old")
    (tmp_path / "atomcrew.db").write_bytes(b"new")
    legacy.rename_database(tmp_path)
    assert (tmp_path / "atomcrew.db").read_bytes() == b"new" and (tmp_path / "agentos.db").exists()


def test_old_keychain_entries_are_adopted_and_deleted_everywhere(memory_keyring):
    memory_keyring.store[("agentos", "groq_api_key")] = "gsk_old"
    p = Platform()
    assert p.get_secret("groq_api_key") == "gsk_old"
    assert memory_keyring.store[("atomcrew", "groq_api_key")] == "gsk_old"  # copied to the new name
    assert p.delete_secret("groq_api_key") is None
    assert memory_keyring.store == {}  # a deleted key must not come back from the old entry
    assert p.get_secret("groq_api_key") is None


def test_wipe_also_finds_the_old_shell_folders(monkeypatch, tmp_path):
    monkeypatch.setenv("LOCALAPPDATA", str(tmp_path / "L"))
    monkeypatch.setenv("APPDATA", str(tmp_path / "R"))
    dirs = WindowsPlatform().shell_data_dirs()
    assert tmp_path / "L" / "dev.agentos.desktop" in dirs and tmp_path / "R" / brand.APP_IDENTIFIER in dirs


def test_wipe_accepts_a_not_yet_moved_old_folder(tmp_path):
    class OldHome(Platform):
        def home_dir(self):
            return tmp_path / ".agentos"

    assert wipe.plan(OldHome()).home is None  # allowed (nothing there), not "refusing to wipe"
    with pytest.raises(ValueError):
        class Elsewhere(Platform):
            def home_dir(self):
                return tmp_path / "Documents"

        wipe.plan(Elsewhere())


def test_wipe_removes_a_sandbox_profile_made_under_the_old_name(monkeypatch):
    from app.platform import win_sandbox

    asked = []
    monkeypatch.setattr(win_sandbox, "delete_profile", lambda name: asked.append(name) or name.startswith("agentos"))
    assert WindowsPlatform().remove_code_sandbox() is True  # only the old one existed
    assert asked == ["atomcrew.code-sandbox", "agentos.code-sandbox"]
