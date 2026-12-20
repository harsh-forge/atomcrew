/** The docs sidebar, in reading order. Each slug is a file under src/content/docs/ (without `.md`). */
export const SIDEBAR = [
  { label: 'Overview', slug: 'docs' },
  {
    label: 'Getting started',
    items: ['docs/getting-started/install', 'docs/getting-started/first-run', 'docs/getting-started/ai-providers'],
  },
  {
    label: 'Using the app',
    items: [
      'docs/using/chat-and-agents',
      'docs/using/approvals',
      'docs/using/file-search',
      'docs/using/mail-calendar-watches',
      'docs/using/morning-brief',
      'docs/using/screen-time-and-health',
      'docs/using/ai-usage',
      'docs/using/command-palette',
      'docs/using/orb-and-wheel',
    ],
  },
  {
    label: 'Extensions',
    items: ['docs/extensions/install-and-permissions', 'docs/extensions/build-an-extension'],
  },
  {
    label: 'Reference',
    items: ['docs/privacy-and-security', 'docs/updates-and-uninstall', 'docs/troubleshooting', 'docs/faq'],
  },
  {
    label: 'Developers',
    items: ['docs/developers/build-from-source', 'docs/developers/contributing'],
  },
]
