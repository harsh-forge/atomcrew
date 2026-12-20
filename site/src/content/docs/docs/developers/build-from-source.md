---
title: Build from source
description: Run the desktop app from a checkout of the repository.
---

You need Python 3.11 or newer, Node 22 or newer, [pnpm](https://pnpm.io) (the version is pinned in the root
`package.json`) and, for the desktop shell, Rust with the
[Tauri prerequisites](https://v2.tauri.app/start/prerequisites/).

```sh
git clone https://github.com/harsh-forge/atomcrew.git
cd atomcrew
pnpm install
cd backend
python -m venv .venv
.venv\Scripts\activate          # macOS / Linux: source .venv/bin/activate
pip install -r requirements-dev.txt
cd ..
pnpm --filter desktop tauri dev  # the shell starts the backend from backend/ itself
```

Tests need no API keys:

```sh
cd backend && pytest
pnpm --filter desktop check
```

## Where to read next

| Topic | Document |
|---|---|
| How the pieces fit | [docs/ARCHITECTURE.md](https://github.com/harsh-forge/atomcrew/blob/HEAD/docs/ARCHITECTURE.md) |
| The desktop app | [docs/DESKTOP.md](https://github.com/harsh-forge/atomcrew/blob/HEAD/docs/DESKTOP.md) |
| Agents and tools | [docs/AGENTS_AND_TOOLS.md](https://github.com/harsh-forge/atomcrew/blob/HEAD/docs/AGENTS_AND_TOOLS.md) |
| Approvals | [docs/HITL.md](https://github.com/harsh-forge/atomcrew/blob/HEAD/docs/HITL.md) |
| Configuration | [docs/CONFIGURATION.md](https://github.com/harsh-forge/atomcrew/blob/HEAD/docs/CONFIGURATION.md) |
| Releasing | [docs/RELEASING.md](https://github.com/harsh-forge/atomcrew/blob/HEAD/docs/RELEASING.md) |
| Every developer doc | [docs/README.md](https://github.com/harsh-forge/atomcrew/blob/HEAD/docs/README.md) |

This website lives in `site/` (Astro and Starlight): `pnpm --filter site dev` runs it locally.
