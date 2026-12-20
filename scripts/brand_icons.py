"""Makes every app icon, favicon and site image from the one logo file, packages/shared/src/logo.svg (D-57).

    python scripts/brand_icons.py

Writes apps/desktop/src-tauri/icons/* (through `tauri icon`: Windows .ico, macOS .icns, Linux and Store PNGs),
frontend/public/favicon.svg, site/public/icon.png (256 px) and site/public/favicon.png (32 px).
Needs `pnpm install` once. Commit the changed files; nothing else reads the SVG at build time except the web apps'
imports.
"""
from __future__ import annotations

import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LOGO = ROOT / "packages" / "shared" / "src" / "logo.svg"
TAURI_ICONS = ROOT / "apps" / "desktop" / "src-tauri" / "icons"

# (made by `tauri icon`, copied to) - the site uses the same pixels as the desktop app.
SITE_COPIES = (
    (TAURI_ICONS / "128x128@2x.png", ROOT / "site" / "public" / "icon.png"),
    (TAURI_ICONS / "32x32.png", ROOT / "site" / "public" / "favicon.png"),
)
FAVICON_SVG = ROOT / "frontend" / "public" / "favicon.svg"


def make_desktop_icons() -> None:
    pnpm = shutil.which("pnpm")
    if pnpm is None:
        raise SystemExit("pnpm not found: install it, then run `pnpm install` in the repository root")
    with tempfile.TemporaryDirectory() as out:
        subprocess.run([pnpm, "--filter", "desktop", "tauri", "icon", str(LOGO), "--output", out], cwd=ROOT, check=True)
        # Only the files the shell ships; `tauri icon` also makes Android and iOS sets we do not build.
        for shipped in TAURI_ICONS.iterdir():
            if shipped.is_file():
                shutil.copyfile(Path(out) / shipped.name, shipped)


def copy_web_icons() -> None:
    shutil.copyfile(LOGO, FAVICON_SVG)
    for source, target in SITE_COPIES:
        shutil.copyfile(source, target)


def main() -> int:
    make_desktop_icons()
    copy_web_icons()
    for path in (TAURI_ICONS, FAVICON_SVG, *(target for _, target in SITE_COPIES)):
        print(f"updated {path.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
