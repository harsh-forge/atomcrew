/** The UI fragments layered over the hero screenshot: the same moments the app shows, with fictional sample data
 *  (the names match the screenshots). */
export const HERO_APPROVAL = {
  label: 'Needs your approval',
  action: 'Send email',
  rows: [
    ['To', 'priya@example.com, alex@example.com'],
    ['Subject', 'Q3 report review, Thursday 14:00'],
  ],
} as const

export const HERO_SEARCH = {
  query: 'q3 report',
  shortcut: 'Ctrl K',
  results: [
    { name: 'Q3-report-final.pdf', where: 'Documents\\Reports', when: 'edited yesterday' },
    { name: 'Q3-report-draft.docx', where: 'Documents\\Reports', when: '3 days ago' },
  ],
} as const

export const HERO_TOAST = {
  source: 'Watch',
  text: 'Lumen Labs replied about the interview',
  when: '2 min ago',
} as const
