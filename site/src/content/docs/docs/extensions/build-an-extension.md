---
title: Build an extension
description: The extension folder, manifest.json, the server, permissions and signing.
---

An extension is a folder with a `manifest.json` and an MCP server, plus an optional UI module. The built-ins in the
repository's [`extensions/`](https://github.com/harsh-forge/atomcrew/tree/HEAD/extensions) folder are complete
examples, and the full reference is
[`docs/EXTENSIONS.md`](https://github.com/harsh-forge/atomcrew/blob/HEAD/docs/EXTENSIONS.md).

## Folder layout

```text
<id>/
├── manifest.json          the folder name must equal "id"
├── server/                the MCP server: a Python package + requirements.txt, or an executable
│   ├── requirements.txt
│   └── notes/server.py
└── ui/index.js            optional
```

To try one locally, put the folder in `extensions` inside the app's data folder (`~/.atomcrew/extensions/`) and
restart the app.

## manifest.json

```json
{
  "manifest_version": 1,
  "id": "notes",
  "name": "Notes",
  "version": "1.0.0",
  "publisher": "your-name",
  "description": "Search and summarise your notes.",
  "core": { "min": "0.1.0" },
  "permissions": ["files.read"],
  "secrets": [{ "name": "NOTES_API_KEY", "description": "Optional: sync with the notes service" }],
  "server": { "type": "python", "module": "notes.server" },
  "read_only_tools": ["notes_search"]
}
```

| Field | Rule |
|---|---|
| `id` | 3 to 64 characters of `a-z`, `0-9` and `-`; equals the folder name; never changes after release |
| `version` | A [semantic version](https://semver.org), such as `1.2.0` |
| `core` | The app versions it works with: `min` required, `max` optional, both inclusive |
| `permissions` | From `files.read`, `files.write`, `gmail`, `calendar`, `network`, `shell`, `notifications` |
| `secrets` | Names only (`UPPER_SNAKE`). Values live in the keychain; a manifest with a value is rejected |
| `server` | `{"type": "python", "module": ...}` runs `python -m <module>` in its own virtual environment built from `server/requirements.txt`; or `{"type": "executable", "path": ...}` |
| `ui` | `{"module": "ui/index.js", "slot": "panel" or "radial"}`; `radial` adds a slice to the shortcut wheel |
| `read_only_tools` | A hint only: tools are still approval-gated unless the app can verify they are read-only |

Unknown fields are rejected, so typos fail loudly instead of being ignored.

## The server

Speak MCP over standard input and output; the official MCP SDK does this for you. Write logs to **stderr**, because
stdout is the protocol: the last 200 lines appear under **Show log**. The process gets a minimal environment and
**only the secrets its manifest declares**, never the app's own AI keys. Tool calls time out after 60 seconds.

Results pass through the app's filter before a model sees them: one-time codes are redacted and output size is
bounded.

## Signing and publishing

Registry releases are zips with `manifest.json` at the root, signed with an ed25519 key. The command-line tool that
comes with the backend creates the key and the signature:

```sh
atomcrew ext-keygen publisher.pem
atomcrew ext-sign notes-1.0.0.zip --key publisher.pem --id notes --version 1.0.0 --publisher your-name
```

The second command prints the entry for the registry's `index.json`. The app trusts only publisher keys that ship
with it, so getting into the registry goes through the project: open an issue on
[GitHub](https://github.com/harsh-forge/atomcrew/issues).
