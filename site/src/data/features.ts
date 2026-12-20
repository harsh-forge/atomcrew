import type { ScreenshotId } from './screenshots'

export interface Feature {
  id: string
  /** Mono label above the title. */
  label: string
  title: string
  body: string
  points: readonly string[]
  screenshot: ScreenshotId
  /** Docs page with the details (path under /docs/). */
  docs: string
}

/** The main features, shown as alternating text + screenshot rows. */
export const FEATURES: readonly Feature[] = [
  {
    id: 'agents',
    label: 'Agents and approvals',
    title: 'Agents that ask before they act',
    body:
      'A supervisor sends each request to the agent that fits it: research, coder, vision, mail or calendar. ' +
      'Anything that sends, writes or runs code stops on an approval card first.',
    points: [
      'Confirm, Reject, or Edit the arguments before anything happens.',
      'The preview is exactly what will be sent or created.',
      'Every decision is written to an audit log on your PC.',
    ],
    screenshot: 'chat',
    docs: 'using/approvals/',
  },
  {
    id: 'search',
    label: 'File search',
    title: 'Every file, found as you type',
    body:
      'A filename index of every fixed drive answers in milliseconds and stays current while you work. ' +
      'Plain language works without any key: "invoice pdf from last month".',
    points: [
      'Search inside the folders you choose, by words and, with Ollama, by meaning.',
      'Keys, password exports and system folders are never indexed.',
    ],
    screenshot: 'search',
    docs: 'using/file-search/',
  },
  {
    id: 'brief',
    label: 'Morning Brief',
    title: 'Your day, in one read',
    body:
      'The first time you open the app each day: meetings, mail, warnings, AI spend and pending watches, ' +
      'with a short written summary on top.',
    points: ['Each card says why when it has nothing to show.', 'Home keeps a live copy of the same cards.'],
    screenshot: 'brief',
    docs: 'using/morning-brief/',
  },
  {
    id: 'mail',
    label: 'Mail and watches',
    title: 'Mail sorted, replies watched',
    body:
      'Gmail triage into Important and FYI with a summary of the past day. Ask "tell me when they reply" ' +
      'and a watch notifies you, with an approval-gated follow-up draft if no reply comes.',
    points: [
      'One-time login codes are shown once and never reach the model.',
      'Drafts are created only with the exact text you approved.',
    ],
    screenshot: 'mail',
    docs: 'using/mail-calendar-watches/',
  },
  {
    id: 'screen-time',
    label: 'Screen time and health',
    title: 'Know what your computer is doing',
    body:
      'Screen time per app, plus disk, memory, CPU hogs, startup apps and battery health, with findings and ' +
      'suggested fixes. All measured locally, works offline.',
    points: ['Today or this week, per app and per day.', 'Findings come with the evidence and a suggested fix.'],
    screenshot: 'screen-time',
    docs: 'using/screen-time-and-health/',
  },
  {
    id: 'extensions',
    label: 'Extensions',
    title: 'Built from extensions, open to more',
    body:
      'Search, mail, calendar, watches, health and usage are all extensions in the same format you can build. ' +
      'Each runs in its own process and shows its permissions before install.',
    points: ['Registry installs are signature-checked.', 'Turn any extension off, restart it, or read its log.'],
    screenshot: 'extensions',
    docs: 'extensions/install-and-permissions/',
  },
]

export interface Extra {
  title: string
  body: string
}

/** Smaller things that ship with the app, listed as text under the feature rows. */
export const EXTRAS: readonly Extra[] = [
  { title: 'Shortcut wheel', body: 'Ctrl+Shift+Space opens a ring of shortcuts at the cursor, anywhere in Windows.' },
  { title: 'Floating orb', body: 'Close the window and a small orb stays on top for a quick chat.' },
  { title: 'Command palette', body: 'Ctrl+K for apps, pages, quick maths, or a question for the agent.' },
  { title: 'AI usage', body: 'Tokens and cost by model, for these agents and Claude Code, with budgets.' },
]
