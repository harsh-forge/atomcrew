---
title: Connect an AI provider
description: Which AI providers AtomCrew uses, how to add a key, and what works without one.
---

AtomCrew uses **your own key** with the AI provider: requests go from your computer straight to that provider, and
its terms, limits and any charges apply to you.

## Groq (used today)

Chat, the agents, mail triage and the written summaries use [Groq](https://groq.com) today. Groq offers free keys.

1. Create a key at [console.groq.com/keys](https://console.groq.com/keys).
2. Paste it in the first-run wizard, or later in **Settings → Keys → Groq**.

The key goes to the OS keychain (Windows Credential Manager, macOS Keychain or Secret Service on Linux). Settings
shows whether a key is set, never the key itself, and **Remove** deletes it from the keychain.

The default model is `qwen/qwen3.8-27b`, with two fallback models tried in order when it is busy or retired. You can
change the model in **Settings**. Groq retires models from time to time: if chat says the model is gone, pick a
current one from [Groq's model list](https://console.groq.com/docs/models).

## Other keys

| Key | What it adds |
|---|---|
| **Tavily** | Web search for the research agent. Optional; without it the agent says web search is not set up. |
| **OpenAI**, **Anthropic** | Stored now, used once provider choice arrives in the app. |
| **Google client secret** | Needed to connect Gmail and Calendar, see [Mail, calendar and watches](../../using/mail-calendar-watches/). |

More providers (OpenAI, Anthropic, OpenAI-compatible hosts and a local [Ollama](https://ollama.com)) are being wired
into the app.

## Local models for search

Meaning search inside your chosen folders uses a local [Ollama](https://ollama.com) with the `nomic-embed-text` model,
if one is running. Nothing is sent anywhere for it. Without Ollama, content search is keyword-only and nothing fails.

## The web demo

A hosted web version of the same backend exists for trying the agents in a browser. There you can paste your own
Groq key for the session only: it is sent with each chat request, never stored, logged or traced, and is gone when
you reload the page. The desktop app never needs this.
