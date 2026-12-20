---
title: Troubleshooting
description: The doctor command, and fixes for the most common problems.
---

## Run the doctor

The bundled command-line tool checks the install without starting the app and prints a fix for each problem it
finds: Python, the data folder and free space, `config.toml`, the keychain, which AI keys are set (names only, never
values), the databases and their migrations, Ollama, extensions and OS features.

On Windows the tool is `atomcrewd.exe` in the `atomcrewd` folder next to the installed app:

```sh
atomcrewd doctor
atomcrewd doctor --json    # machine-readable
```

It exits with code 1 when a check fails. From a source checkout the command is `atomcrew doctor`.

## Common problems

**The status card says the backend failed or stopped.** The app restarts its local service a few times on its own.
If it keeps failing, the card shows the reason and technical details; press **Retry**, then run the doctor.

**Chat says it is not set up, or answers with an error.** Chat needs an AI key: add a Groq key in **Settings → Keys**
and let the app restart. If chat says the model is gone, Groq retired it: pick a current model in **Settings**.

**Web search does not work.** It needs a Tavily key (**Settings → Keys → Tavily**).

**Content search says keyword-only.** Meaning search needs a local [Ollama](https://ollama.com) with the
`nomic-embed-text` model (`ollama pull nomic-embed-text`). Everything else works without it.

**A file is missing from search.** The first scan of a large disk takes a few minutes. Secret files (keys, `.env`,
password exports) and system or cache folders are never indexed on purpose.

**Mail, Calendar or Watches say Google is not connected.** Follow
[Connect Google](../using/mail-calendar-watches/#connect-google). Both the client ID and the client secret are
needed, then a restart.

**Screen time is empty.** Background collection is off: turn it on in **Settings**.

**Windows or macOS refuses to open the app.** The installers are not code-signed yet; see
[Install](../getting-started/install/).

**The code interpreter says it cannot run code.** Running code is only available on Windows, inside the sandbox.

## Still stuck?

[Open an issue](https://github.com/harsh-forge/atomcrew/issues) with what you did, what you expected, and the output of
`atomcrewd doctor`. It never prints your keys, but check before pasting anything.
