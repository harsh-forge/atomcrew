---
title: Approvals
description: How AtomCrew asks before it acts, and the three ways to answer.
---

The agents never act on their own. Every tool that has an effect outside the chat pauses and shows an
**approval card** with a full preview of exactly what will happen.

## What needs approval

- Sending an email
- Creating a calendar event (which also emails the attendees)
- Saving a fact to long-term memory
- Running code
- Extension actions that change something, such as creating or stopping a watch or writing a follow-up draft.
  Only built-in extensions' declared read-only tools skip the card.

Reading is not gated: searching mail, listing events, searching files and looking up the weather run straight away.
Writing a Gmail **draft** does not send anything and needs no approval.

## Three answers

| Button | What happens |
|---|---|
| **Approve** | The action runs exactly as shown. |
| **Reject** | Nothing happens. The agent tells you it was cancelled. |
| **Edit** | Change the fields first (for example the recipient, subject or body of an email), then approve the edited version. A required field cannot be left empty. |

You can also type your answer. Any negative word ("no", "don't", "cancel", "stop") rejects; a hesitant one ("maybe",
"wait", "but") makes the assistant ask again; a clear yes ("yes", "ok", "go ahead", "send it") confirms. When in
doubt it asks again rather than act.

If several actions are waiting at once, the card shows all of them. Approve or Reject applies to all; Edit changes
the one you edit.

## Safe by construction

- **The preview is the action.** What you approve is exactly what is sent or created. If you edit an email, the edited
  text is what goes out.
- **No double runs.** A conversation runs one request at a time, so a double click or a retry can never send the same
  email twice.
- **Paused actions survive restarts.** Close the app with a card waiting, and it is still waiting when you come back.
- **Every decision is logged** in an audit log on your computer: what was proposed, what you changed, and your answer.
- **Text from outside is data, not instructions.** Emails, web pages and documents are marked as untrusted before the
  model sees them; text that looks like an injection attempt is flagged, and even a fooled agent can only *propose*
  an action, which you see first.
