---
title: Chat and agents
description: How the assistant routes your request to the right agent, and what each agent can do.
---

Chat looks like one assistant, but behind it a **supervisor** reads each message and hands it to the agent that fits.
If a request needs several steps ("find the report, check when we are free, draft an invite"), it passes the work
along, up to three agents per message.

| Agent | What it does | Tools |
|---|---|---|
| **Research** | General questions, greetings, web search, weather, maths, remembering facts you ask it to | Web search (with a Tavily key), weather, calculator, memory |
| **Coder** | Writes Python and, after your approval, runs it | Code interpreter (Windows, in a sandbox) |
| **Vision** | Describes and reads images you attach | Image analysis |
| **Mail** | Searches and reads Gmail, writes drafts, sends after approval | Gmail (after you connect Google) |
| **Calendar** | Lists events, finds free time, creates events after approval | Google Calendar |
| **Extensions** | Uses the tools of your installed extensions: file search, screen time, health, watches and more | Extension tools |

## Conversations

The left column lists your conversations: rename or delete them there, and **New chat** starts a fresh one. History is
stored on your computer. The model only sees the most recent part of a long conversation, but nothing is ever deleted
from what is stored.

## Attachments

Attach an image to a message and the vision agent can describe it or read the text in it. Uploads are limited to
10 MB.

## When something needs your approval

Anything that sends, writes, saves or runs stops on an [approval card](../approvals/). You can also answer in
the chat box: "yes" confirms, "no" rejects, and anything unclear makes the assistant ask again.

## Running code

On Windows the coder agent runs approved Python in a sandbox: no network, no access to your files beyond a temporary
folder, limited memory and a time limit. On macOS and Linux the code is never run for now; the agent says so.

:::caution[AI answers can be wrong]
Summaries, drafts and answers come from a language model. Check anything that matters before you rely on it or send
it. They are not professional (medical, legal or financial) advice.
:::
