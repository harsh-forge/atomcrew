---
title: Mail, calendar and watches
description: Connect Google, triage mail, see your agenda, and get told when someone replies.
---

## Connect Google

Gmail and Calendar need your own Google OAuth client while the app's own is in testing. Once:

1. In [Google Cloud Console](https://console.cloud.google.com/), create a project, enable the Gmail API and the
   Google Calendar API, and create an OAuth client of type **Desktop app**.
2. In **Settings → Keys**, save its secret as **Google client secret**.
3. In **Settings → Google**, paste the client ID (it ends in `.apps.googleusercontent.com`), save, and restart the
   app when asked.
4. Click **Connect**. Your browser opens Google's sign-in; the app picks up the connection by itself.

The app asks only for reading mail, writing drafts, calendar events and free/busy. **Disconnect** in Settings revokes
its access. Google tokens are kept in the OS keychain.

## Mail

The **Mail** page shows the past day of Gmail:

- **Login codes** on top: one-time codes from your mail, with a Copy button. They are shown only here, hidden again
  after a few minutes, and **never sent to the AI model**: codes are replaced by `[REDACTED_CODE]` before any model
  sees an email.
- A short written **summary**, then **Important**, **FYI** and **Promotions** lists. Gmail's own categories are used
  where they exist; the AI sorts the rest (marked "AI"). Spam is only counted.

In chat, the mail agent can search and read mail, write drafts, and send after your approval.

## Calendar

The **Calendar** page shows today's or tomorrow's events and the free slots between them, refreshed every few
minutes. In chat, the calendar agent can list events, find a time when you are free, and create an event after your
approval (which also emails the attendees). Times use your computer's time zone.

## Watches

A watch tells you when someone replies to a thread you sent.

- Ask in chat: "tell me when Stripe replies", or press **Watch** on a suggestion on the **Watches** page (it suggests
  threads you sent in the last 14 days that look like they await an answer).
- New mail is checked every 5 minutes. When the reply arrives you get a notification in the app, and the watch
  shows the reply with its category (interview, assignment, rejection or other).
- If no reply comes within 7 days, **Draft follow-up** asks the agent for a polite follow-up. It is saved as a Gmail
  draft only after you approve its exact recipient, subject and text.

When the agent creates or stops a watch for you in chat, that goes through approval too.
