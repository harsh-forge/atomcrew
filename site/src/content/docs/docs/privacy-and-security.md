---
title: Privacy and security
description: What stays on your computer, when data leaves it, and how the app keeps the agents in check.
---

The desktop app is local-first. It has **no account, no telemetry, no analytics and no server of ours**: the project
never receives your data.

## What stays on your computer

- **Your data:** chats, approvals, mail triage results, watches, Morning Briefs, search indexes, health and screen-time
  readings, AI usage records and settings, in the app's data folder in your home directory (`~/.atomcrew`).
- **Your secrets:** AI provider keys and Google sign-in tokens are kept in the operating system's keychain (Windows
  Credential Manager, macOS Keychain, Secret Service on Linux), never in a plain file.
- **Search, health, screen time and AI usage** run fully offline. Meaning search uses a local Ollama if you have one.

## When data leaves your computer

Only when you use the feature, and only to the service that feature needs:

| Feature | Sent to | What is sent |
|---|---|---|
| Chat, mail triage, summaries | Your AI provider (currently Groq), with your own key | The messages and the context the agent needs for that request |
| Gmail and Calendar | Google, after you sign in | Requests to read mail and calendar, create drafts and add events. Anything that writes asks you first |
| Web search (with a Tavily key) | Tavily | The search query |
| Weather | wttr.in | The place you asked about |
| Updates | GitHub | A check for a newer version (your IP address and app version, as any download) |
| Extension registry | GitHub | A download of the list of available extensions |
| Extensions you install | What that extension declares | Shown before install; its author's terms apply |

Google data is used only to provide these features to you. It is not sold, shared, or used to train models.

## How the agents are kept in check

- **Approval before every side effect.** Sending, creating, saving and running code pause with a full preview; see
  [Approvals](../using/approvals/). Every decision is logged on your computer.
- **Outside text is data.** Emails, web results, documents and text from images are marked as untrusted before a model
  sees them, and text that looks like an injection attempt ("ignore previous instructions") is flagged. Even a fooled
  agent can only propose an action, which you see first.
- **One-time codes never reach a model.** Login codes in mail are replaced by `[REDACTED_CODE]` before any agent reads
  an email, and extension output goes through the same filter.
- **Code runs sandboxed.** On Windows, approved code runs with no network, no access to your files beyond a temporary
  folder, limited memory and a time limit. On macOS and Linux code is not run.
- **Signed updates only.** The app installs only updates signed with the project's key, and refuses an older version.
- **Extensions are isolated.** Each runs in its own process with only the secrets it declares; registry installs are
  signature-checked.
- **Local service, local token.** The app's backend listens only on your own computer and answers only requests that
  carry its private token.

## Deleting your data

- **Disconnect Google** in Settings, or remove the app from your Google Account's security page.
- **Remove a key** in Settings to delete it from the keychain.
- **Delete everything**: see [Updates and uninstall](../updates-and-uninstall/).

## Reporting a security problem

Please report it privately as described in
[SECURITY.md](https://github.com/harsh-forge/atomcrew/blob/HEAD/SECURITY.md), not in a public issue. The full privacy
statement is [PRIVACY.md](https://github.com/harsh-forge/atomcrew/blob/HEAD/PRIVACY.md).
