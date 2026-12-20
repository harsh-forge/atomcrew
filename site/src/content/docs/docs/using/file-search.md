---
title: File search
description: Find any file by name on every drive, and search inside the folders you choose.
---

The **Search** page has two tabs: **Files** finds files and folders by name on every drive, **Contents** searches
inside the documents in the folders you picked. Results appear as you type. Each result has **Open** and
**Show in folder**.

## Files: every drive, by name

The app keeps an index of the name and path of every file on your fixed drives. It answers in a few milliseconds,
also with millions of files, and stays current: changes are picked up within about a second, with a quick rescan
every 6 hours and a full one weekly.

- Type any part of a name: `invoice 2024`, `resume`, `.pdf`.
- **Plain language works without a key.** "invoice pdf from last month" is understood as a PDF named like *invoice*
  changed last month. The chips under the box show how your words were understood.
- Press <kbd>Enter</kbd> to let the AI model understand a harder request (needs a key), or choose
  **Search the exact text** to turn the interpretation off.

The index never reads file contents. It never stores secret files (`.env`, private keys, password-manager exports,
credentials) and never walks system and noise folders such as `node_modules`, `.git`, the recycle bin or temp
folders.

## Contents: inside your chosen folders

Choose the folders in the first-run wizard or in **Settings**. Their text is extracted and indexed every 30 minutes,
and right after you change the folder list.

- Supported: text and code files, PDF, Word (`.docx`), PowerPoint (`.pptx`) and Excel (`.xlsx`).
- Not supported: old Office formats (`.doc`, `.ppt`, `.xls`), scanned PDFs (no OCR) and images.
- Search matches **words** always and **meaning** too when a local [Ollama](https://ollama.com) runs with the
  `nomic-embed-text` model. Without Ollama, content search is keyword-only and says so.

## In chat

The agents can use the same search: ask "find my tax pdf from March" or "which document mentions the offsite
budget?". Searches are read-only and need no approval.
