---
title: First run
description: The first-run wizard, the intro, and the first things to try.
---

The first time AtomCrew starts it shows a short circuit-board intro (skip it with a click; turn it off in
**Settings → Appearance**), then a setup wizard with three steps.

1. **AI key (optional).** Paste a [Groq key](https://console.groq.com/keys) to turn on chat and the agents. It is
   stored in your operating system's keychain, never in a file. You can skip this and add a key later in
   **Settings**.
2. **Folders to search inside.** Pick the folders whose contents (documents, PDFs, notes, code) should be
   searchable. File *names* on every drive are indexed either way; this step is only for searching *inside* files.
3. **Done.** The app restarts its local service if you saved a key, then opens **Home**.

## What happens in the background

- The first time, the app builds a file-name index of every fixed drive. On a large disk this takes a few minutes
  and runs in a separate, short-lived process; search already returns results while it runs.
- If you chose folders, their text is indexed for content search every 30 minutes and right after you change them.
- Health readings (CPU, memory, disk, battery) and screen time are collected locally while background collection
  is on.

## Try these

- Press <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>Space</kbd> to open the [shortcut wheel](../../using/orb-and-wheel/).
- Press <kbd>Ctrl</kbd>+<kbd>K</kbd> in the app for the [command palette](../../using/command-palette/).
- Ask the chat "what's the weather in Paris?" or "find my resume pdf".
- Connect Google in **Settings → Google** to use [mail, calendar and watches](../../using/mail-calendar-watches/).
