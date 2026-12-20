export interface FaqEntry {
  question: string
  answer: string
  /** Docs page with more (path under /docs/). */
  more?: string
}

/** Questions on the landing page. Keep answers short; the docs carry the detail. */
export const FAQ: readonly FaqEntry[] = [
  {
    question: 'Is it free?',
    answer:
      'Yes. The app is open source under the MIT licence. AI features use your own provider key, so any charges ' +
      'come from that provider; Groq offers free keys.',
  },
  {
    question: 'Do I need an AI key?',
    answer:
      'Not to start. File search, health, screen time and AI usage work fully offline. Chat, mail triage and the ' +
      'written summaries need a key; Groq is the provider used today.',
    more: 'getting-started/ai-providers/',
  },
  {
    question: 'Does my data leave my computer?',
    answer:
      'Only when you use a feature that needs a service: chat goes to your AI provider, mail and calendar to Google ' +
      'after you sign in. There is no account, no telemetry and no server of ours.',
    more: 'privacy-and-security/',
  },
  {
    question: 'Can the agents do something without asking me?',
    answer:
      'No. Sending mail, creating events, saving memories, running code and extension actions that change things ' +
      'all stop on an approval card with a full preview. You can confirm, reject or edit.',
    more: 'using/approvals/',
  },
  {
    question: 'Which systems does it run on?',
    answer:
      'Windows first: it is the most polished, and the only one where the coder agent can run code (in a sandbox). ' +
      'Builds for macOS (Apple silicon) and Linux (.deb and AppImage) come with every release.',
    more: 'getting-started/install/',
  },
  {
    question: 'Why does Windows or macOS warn when I open it?',
    answer:
      'The installers are not code-signed yet. On Windows choose More info, then Run anyway; on macOS right-click ' +
      'the app and choose Open.',
    more: 'getting-started/install/',
  },
  {
    question: 'How do I remove everything it stored?',
    answer:
      'Tick "Delete the application data" when you uninstall, or run the wipe command. Both remove the data folder, ' +
      'the app\u2019s browser data and every keychain entry it created.',
    more: 'updates-and-uninstall/',
  },
]
