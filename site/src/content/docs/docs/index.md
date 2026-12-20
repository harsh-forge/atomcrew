---
title: Overview
description: What AtomCrew is, what it can do, and where to start.
---

AtomCrew is a local-first AI companion for your desktop. A team of agents handles chat, research, code, images, mail
and calendar; built-in tools search every drive, sort your mail, watch for replies and keep an eye on your computer.
Everything runs on your machine, and anything that changes something waits for your approval.

## Start here

1. [Install the app](getting-started/install/) for Windows, macOS or Linux.
2. Go through the [first run](getting-started/first-run/): an optional AI key and the folders to
   search inside.
3. Press <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>Space</kbd> anywhere to open the
   [shortcut wheel](using/orb-and-wheel/).

## What works without an AI key

File search (including plain-language file search), health, screen time and AI usage run fully offline. Chat, mail
triage, the Morning Brief summary and the agents need a key from an [AI provider](getting-started/ai-providers/).

## How it is put together

The window you see is a small native shell (Tauri). It starts a private local service on your computer that runs the
agents, the approvals and the scheduled jobs, and stores everything in a data folder in your home directory. Each
extension runs as its own process. Nothing goes to a server of ours, because there is none.

:::note[Windows first]
Windows is the most polished platform today. macOS (Apple silicon) and Linux builds ship with every release; a few
features, such as running code in the sandbox, are Windows only for now.
:::
