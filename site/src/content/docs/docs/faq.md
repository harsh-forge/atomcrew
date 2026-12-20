---
title: FAQ
description: Frequently asked questions about AtomCrew.
---

## Is it free?

Yes. The app is open source under the [MIT License](https://github.com/harsh-forge/atomcrew/blob/HEAD/LICENSE). AI
features use your own provider key, so any charges come from that provider. Groq offers free keys.

## Do I need an AI key?

Not to start. File search, health, screen time and AI usage work fully offline. Chat, mail triage and the written
summaries need a key; see [Connect an AI provider](../getting-started/ai-providers/).

## Which systems does it run on?

Windows first: it is the most polished and the only one where the coder agent runs code (in a sandbox). Every release
also ships macOS (Apple silicon) and Linux (`.deb` and AppImage) builds.

## Does my data leave my computer?

Only when you use a feature that needs a service, and only to that service. See
[Privacy and security](../privacy-and-security/).

## Can the agents do something without asking?

No. Sending mail, creating events, saving memories, running code and extension actions that change something pause
for your [approval](../using/approvals/) with a full preview.

## Can I use it with OpenAI, Anthropic or a local model?

Groq is the chat provider today. You can already store OpenAI and Anthropic keys; the app will use them once provider
choice arrives. A local Ollama is used for meaning search today.

## Are the answers always right?

No. Summaries, triage, drafts and chat replies come from a language model: check anything that matters before you rely
on it or send it.

## Is there a web version?

The same backend also runs as a multi-user web service you can host yourself; see the
[README](https://github.com/harsh-forge/atomcrew#server-mode-web-app). This site and the docs cover the desktop app.

## How do I remove everything?

See [Updates and uninstall](../updates-and-uninstall/).
