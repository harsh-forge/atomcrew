"""The product name lives in app/core/brand.py (D-31): no new hard-coded names, and old env names keep working."""
import ast
from pathlib import Path

from app.core import brand, config

APP = Path(__file__).resolve().parents[1] / "app"
NAMES = (brand.NAME, *brand.LEGACY_NAMES)  # neither the current nor an old name may be hard-coded

# Literal names that must NOT follow a rename (stored data) or that sit in agent code frozen until the evals.
ALLOWED = {
    "core/brand.py": None,                               # the constants themselves (and the old names)
    "core/config.py": {"agentos-extensions"},            # the registry's GitHub repository, not the product
    "core/desktop.py": {"local@agentos.desktop"},        # stored identity of the desktop user
    "routers/chat.py": {"agentos_new:"},                 # stored checkpoint thread-key prefix
    "routers/system.py": {"agentos_new:"},
    "core/usage_sources.py": {"agentos"},                # stored ai_usage.source value
    "ai/tools/code_interpreter.py": {"agentos_code_"},
}


def _docstrings(tree: ast.AST) -> set[int]:
    ids = set()
    for node in ast.walk(tree):
        if isinstance(node, (ast.Module, ast.ClassDef, ast.FunctionDef, ast.AsyncFunctionDef)) and node.body:
            first = node.body[0]
            if isinstance(first, ast.Expr) and isinstance(first.value, ast.Constant):
                ids.add(id(first.value))
    return ids


def test_no_hard_coded_product_name_outside_brand():
    offenders = []
    for path in APP.rglob("*.py"):
        rel = path.relative_to(APP).as_posix()
        if "migrations" in rel:
            continue
        allowed = ALLOWED.get(rel, set())
        if allowed is None:
            continue
        tree = ast.parse(path.read_text(encoding="utf-8"))
        docs = _docstrings(tree)
        for node in ast.walk(tree):
            if isinstance(node, ast.Constant) and isinstance(node.value, str) and id(node) not in docs:
                text = node.value.replace("AGENTOS_VISION", "")  # the vision doc's file name, not the product name
                if any(n in text.lower() for n in NAMES) and not any(a in text for a in allowed):
                    offenders.append(f"{rel}:{node.lineno}: {node.value!r}")
    assert not offenders, "use app/core/brand.py instead of the literal name:\n" + "\n".join(offenders)


def test_the_product_is_atomcrew_and_remembers_its_old_name():
    assert (brand.NAME, brand.DISPLAY_NAME, brand.ENV_PREFIX) == ("atomcrew", "AtomCrew", "ATOMCREW")
    assert brand.HOME_DIRNAME == ".atomcrew" and brand.KEYCHAIN_SERVICE == "atomcrew"
    assert brand.APP_IDENTIFIER == "dev.atomcrew.desktop"
    assert brand.LEGACY_NAMES == ("agentos",) and brand.LEGACY_ENV_PREFIXES == ("AGENTOS",)
    assert brand.LEGACY_APP_IDENTIFIERS == ("dev.agentos.desktop",)


def test_old_environment_variables_keep_working(monkeypatch):
    monkeypatch.delenv("ATOMCREW_MODE", raising=False)
    monkeypatch.setenv("AGENTOS_MODE", "desktop")
    assert brand.env_names("MODE") == ["ATOMCREW_MODE", "AGENTOS_MODE"]
    assert config._mode() == "desktop"


def test_legacy_env_prefix_still_selects_the_mode(monkeypatch):
    monkeypatch.setattr(brand, "ENV_PREFIX", "NEWNAME")
    monkeypatch.setattr(brand, "LEGACY_ENV_PREFIXES", ("AGENTOS",))
    monkeypatch.delenv("NEWNAME_MODE", raising=False)
    monkeypatch.setenv("AGENTOS_MODE", "desktop")
    assert brand.env_names("MODE") == ["NEWNAME_MODE", "AGENTOS_MODE"]
    assert config._mode() == "desktop"
    monkeypatch.setenv("NEWNAME_MODE", "server")  # the new name wins
    assert config._mode() == "server"


def test_the_agents_call_themselves_by_the_product_name():
    from app.ai import prompts

    assert prompts.BASE_RULES.startswith(f"You are {brand.DISPLAY_NAME}, ")
    assert f"the system or {brand.DISPLAY_NAME}." in prompts.BASE_RULES  # the security rule names the app too
    assert "$NAME" not in prompts.BASE_RULES
    assert not any(old in prompts.BASE_RULES.lower() for old in brand.LEGACY_NAMES)
