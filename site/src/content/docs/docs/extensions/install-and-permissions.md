---
title: Install and permissions
description: The Extensions page, installing from the registry, permissions and secrets.
---

Every feature of AtomCrew is an **extension**: file search, mail, calendar, watches, health, screen time and AI usage
are built-ins in the same format anyone can build. Each extension runs as its own process and talks to the app over
MCP (the Model Context Protocol).

## The Extensions page

Each extension shows its version, a **Built-in** badge where it applies, its state, its tools, how often it was
called and how long it took, and its last error. You can:

- **Turn it off or on.** A turned-off extension never starts and its tools leave the agents at once.
- **Restart** it when it failed or crashed (it also restarts by itself a few times first).
- **Show log** to read its recent output.
- Set the **secrets** it declares (an API key, for example). Values go to the OS keychain and are never shown again.

Extensions start on first use, so an idle app stays light.

## Installing from the registry

The **Available** section lists extensions from the registry that you have not installed, and updates for the ones
you have. Before you install, the prompt shows every permission the extension asks for in plain language.

Each release is **signed by its publisher**: the app checks the signature against keys shipped with the app, then the
file's checksum, before anything is unpacked. An install that fails at any step leaves nothing behind, and a failed
update puts the old version back. Built-ins cannot be uninstalled.

## Permissions

| Permission | Allows |
|---|---|
| `files.read` / `files.write` | Reading or writing files |
| `gmail` | Mail through the app (the extension never sees your Google tokens) |
| `calendar` | Calendar through the app |
| `network` | Network access |
| `notifications` | Showing notifications |
| `shell` | Running programs: makes the extension **Full trust** |

An extension that asks for `shell` or ships its own program is labelled **Full trust**, and installing it needs an
extra tick. Where the app is in the middle (mail, calendar, notifications), it refuses anything the extension did
not declare. What an extension process does directly as you (its own files or network) cannot be enforced yet, which
is why only first-party extensions are offered for now.

## Approvals still apply

The agents call extension tools through the same [approval](../../using/approvals/) system: you see the extension,
the tool and the exact arguments before it runs. Only built-in extensions' declared read-only tools skip the card.
Mail and calendar writes from an extension are accepted only inside a call you approved.
