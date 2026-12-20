import type {
  AppUsageSummary, CalendarAgenda, ExtensionsOverview, ExtensionView, FastAnswer, FileResult, HealthReport,
  HistoryResponse, MailCode, MailTriage, MorningBrief, RegistryOverview, SearchIntent, SearchResults, SearchStatus,
  SettingsView, ThreadSummary, Watch, WatchSuggestion,
} from 'api-client'

/** Fictional sample data for the website screenshots. Every name, address, file and number is made up. */

/** The fake backend's API root (same origin as the preview server). */
export const API_PREFIX = '/__sample/api/v1'

/** The screenshots are taken at this moment (UTC, a Tuesday morning), so relative times read naturally. */
export const NOW = new Date('2026-03-10T09:12:00Z')

const at = (minutesFromNow: number): string => new Date(NOW.getTime() + minutesFromNow * 60_000).toISOString()
const epoch = (minutesFromNow: number): number => Math.floor((NOW.getTime() + minutesFromNow * 60_000) / 1000)
const today = (time: string): string => `2026-03-10T${time}:00Z`

const THREADS: ThreadSummary[] = [
  { thread_id: 'sample-launch-plan', title: 'Launch plan for the Q3 report', created_at: at(-45), updated_at: at(-2) },
  { thread_id: 'sample-flights', title: 'Flights to Lisbon in April', created_at: at(-1500), updated_at: at(-1440) },
  { thread_id: 'sample-budget', title: 'Team offsite budget', created_at: at(-3000), updated_at: at(-2900) },
  { thread_id: 'sample-reading', title: 'Summarise the research PDFs', created_at: at(-5800), updated_at: at(-5700) },
  { thread_id: 'sample-standup', title: 'Standup notes, week 10', created_at: at(-8600), updated_at: at(-8500) },
]

const HISTORY: HistoryResponse = {
  history: [
    { role: 'user', content: 'Find the latest Q3 report on my laptop, check when Priya and Alex are free this week, and draft an email inviting them to a review.' },
    {
      role: 'assistant',
      content: [
        '- **Files agent:** found `Q3-report-final.pdf` in `Documents\\Reports`, edited yesterday.',
        '- **Calendar agent:** you, Priya and Alex are all free **Thursday 14:00-15:00**.',
        '- **Mail agent:** drafted the invite below. Sending mail waits for your approval.',
      ].join('\n'),
    },
  ],
  pending: {
    reply: '',
    hitl_interrupt: true,
    interrupts: [{
      id: 'sample-send-email',
      data: {
        tool: 'send_email',
        message: 'Send this email?',
        recipient: 'priya@example.com, alex@example.com',
        subject: 'Q3 report review - Thursday 14:00',
        body: 'Hi Priya and Alex, could we review the Q3 report together on Thursday from 14:00 to 15:00? The latest version is attached. Thanks, Sam',
        attachments: ['Q3-report-final.pdf'],
      },
    }],
    pending_count: 1,
  },
}

const SEARCH_STATUS: SearchStatus = {
  available: true,
  reason: null,
  files: { files: 284_310, folders: 41_207, scanning: false, roots: [{ path: 'C:\\', last_scan_at: epoch(-20) }, { path: 'D:\\', last_scan_at: epoch(-20) }] },
  content: { documents: 1_842, chunks: 23_516, vectors: 23_516, folders: ['C:\\Users\\Sam\\Documents', 'C:\\Users\\Sam\\Desktop', 'D:\\Projects'], last_indexed_at: epoch(-15), embeddings_available: true },
}

function fileResult(folder: string, name: string, size: number, minutesAgo: number, query = 'report'): FileResult {
  const path = `${folder}\\${name}`
  const start = path.toLowerCase().lastIndexOf(query)
  const ext = name.includes('.') ? name.slice(name.lastIndexOf('.') + 1) : ''
  return {
    path, name, folder, ext, is_dir: false, size, modified: epoch(-minutesAgo),
    highlights: start >= 0 ? [[start, start + query.length]] : [],
  }
}

const SEARCH_FILES: SearchResults<FileResult> = {
  available: true,
  reason: null,
  results: [
    fileResult('C:\\Users\\Sam\\Documents\\Reports', 'Q3-report-final.pdf', 2_516_582, 870),
    fileResult('C:\\Users\\Sam\\Documents\\Reports', 'Q3-report-draft-v2.pdf', 2_301_442, 4_300),
    fileResult('C:\\Users\\Sam\\Desktop', 'Q3-report-summary.pdf', 412_880, 6_100),
    fileResult('D:\\Projects\\northwind\\exports', 'board-report-q3.pdf', 1_288_004, 9_800),
    fileResult('C:\\Users\\Sam\\Downloads', 'vendor-report-q3-2026.pdf', 734_219, 12_400),
    fileResult('D:\\Archive\\2025', 'Q3-report-2025.pdf', 2_044_730, 260_000),
  ],
}

const SEARCH_INTENT: SearchIntent = {
  query: 'q3 report pdf', types: ['pdf'], exts: ['pdf'], after: null, before: null,
  labels: ['PDF documents', 'name contains "q3 report"'], source: 'rules', model_available: true,
}

const AGENDA_EVENTS = [
  { title: 'Design sync with Priya', start: today('10:00'), end: today('10:30'), all_day: false, location: 'Room 4B' },
  { title: 'Lunch with Alex', start: today('12:30'), end: today('13:30'), all_day: false, location: 'Corner Cafe' },
  { title: 'Q3 report review', start: today('15:00'), end: today('16:00'), all_day: false, location: 'Video call' },
  { title: 'Gym', start: today('18:30'), end: today('19:30'), all_day: false, location: null },
]

const AGENDA: CalendarAgenda = {
  connected: true, day: 'today', date: '2026-03-10', timezone: 'UTC', events: AGENDA_EVENTS,
  free: [
    { start: today('10:30'), end: today('12:30'), minutes: 120 },
    { start: today('13:30'), end: today('15:00'), minutes: 90 },
    { start: today('16:00'), end: today('18:30'), minutes: 150 },
  ],
}

const MAIL: MailTriage = {
  connected: true, hours: 24, total: 37, triaged: true,
  counts: { important: 4, fyi: 9, promo: 19, spam: 5 },
  summary: 'Four messages need you today: Priya wants sign-off on the Q3 slides by noon, Northwind sent the signed contract, your flight to Lisbon changed gate, and the landlord asked about Friday\'s inspection. The rest are updates and newsletters.',
  messages: [
    { id: 'm1', sender: 'Priya Sharma', subject: 'Q3 slides - need your sign-off by noon', snippet: 'I folded in the finance numbers. Can you approve before the 15:00 review?', received: at(-38), class: 'important', source: 'model' },
    { id: 'm2', sender: 'Northwind Legal', subject: 'Signed contract attached', snippet: 'Please find the countersigned agreement attached for your records.', received: at(-95), class: 'important', source: 'model' },
    { id: 'm3', sender: 'Skyline Air', subject: 'Gate change for your flight to Lisbon', snippet: 'Your flight SK 482 now departs from gate B14.', received: at(-140), class: 'important', source: 'model' },
    { id: 'm4', sender: 'Maple Lettings', subject: 'Inspection on Friday', snippet: 'Would 11:00 on Friday work for the yearly inspection?', received: at(-260), class: 'important', source: 'model' },
    { id: 'm5', sender: 'Alex Kim', subject: 'Notes from yesterday', snippet: 'Sharing the whiteboard photos and the action items we agreed on.', received: at(-310), class: 'fyi', source: 'model' },
    { id: 'm6', sender: 'GitHub', subject: '[atomcrew] 3 new pull requests', snippet: 'Review requested on "Add CSV export to usage".', received: at(-420), class: 'fyi', source: 'labels' },
    { id: 'm7', sender: 'City Library', subject: 'Your reservation is ready', snippet: 'The book you reserved is ready for pick-up until Saturday.', received: at(-600), class: 'fyi', source: 'labels' },
    { id: 'm8', sender: 'Orbit Shoes', subject: 'Spring sale: 30% off running shoes', snippet: 'Our biggest sale of the season starts today.', received: at(-700), class: 'promo', source: 'labels' },
  ],
}

const MAIL_CODES: MailCode[] = [
  { message_id: 'c1', sender: 'Northwind Bank', code: '482 913', received: at(-3), expires_at: at(7) },
]

const WATCHES: Watch[] = [
  {
    id: 1, kind: 'job', label: 'Senior designer at Lumen Labs', status: 'replied', rules: { company: 'Lumen Labs', domain: 'lumenlabs.example' },
    created_at: at(-14_000), last_checked: at(-5), followup_due_at: null,
    last_event: { type: 'reply', message_id: 'w1', thread_id: 't1', sender: 'Dana at Lumen Labs', subject: 'Next steps: portfolio interview', received: at(-180), category: 'interview', matched_by: 'domain' },
  },
  {
    id: 2, kind: 'reply', label: 'Invoice 1042 from Acme Print', status: 'followup_due', rules: { contact: 'billing@acmeprint.example' },
    created_at: at(-10_200), last_checked: at(-5), followup_due_at: at(-60), last_event: { type: 'followup_due', at: at(-60) },
  },
  {
    id: 3, kind: 'job', label: 'Product designer at Brightwave', status: 'active', rules: { company: 'Brightwave' },
    created_at: at(-4_300), last_checked: at(-5), followup_due_at: at(5_700), last_event: null,
  },
  {
    id: 4, kind: 'reply', label: 'Apartment viewing with Maple Lettings', status: 'active', rules: { contact: 'hello@maple.example' },
    created_at: at(-2_900), last_checked: at(-5), followup_due_at: at(2_900), last_event: null,
  },
  {
    id: 5, kind: 'reply', label: 'Conference talk proposal', status: 'followed_up', rules: { domain: 'devconf.example' },
    created_at: at(-20_000), last_checked: at(-5), followup_due_at: null,
    last_event: { type: 'followup_drafted', draft_id: 'd1', at: at(-2_000) },
  },
]

const WATCH_SUGGESTIONS: WatchSuggestion[] = [
  { thread_id: 's1', kind: 'job', label: 'UX lead at Fernway', contact: 'careers@fernway.example', subject: 'Application: UX lead', sent_at: at(-1_500) },
  { thread_id: 's2', kind: 'reply', label: 'Quote from Harbor Movers', contact: 'quotes@harbor.example', subject: 'Moving quote for April', sent_at: at(-2_800) },
]

const HEALTH: HealthReport = {
  status: 'info', checked_at: at(-4),
  metrics: {
    sampled_at: at(-4), cpu_percent: 14, ram_percent: 58, ram_used_bytes: 9.3e9, ram_total_bytes: 16e9,
    disks: [{ mount: 'C:\\', percent: 71, used_bytes: 362e9, total_bytes: 512e9 }],
    battery_percent: 84, battery_plugged: true, battery_health_percent: 93,
  },
  top_processes: [
    { name: 'chrome.exe', pid: 4120, cpu_percent: 6.2, rss_bytes: 1.4e9 },
    { name: 'Code.exe', pid: 8812, cpu_percent: 3.1, rss_bytes: 0.9e9 },
    { name: 'Teams.exe', pid: 2290, cpu_percent: 1.8, rss_bytes: 0.6e9 },
  ],
  startup_apps: ['OneDrive', 'Spotify', 'Teams'],
  findings: [{ rule: 'startup_apps', severity: 'info', title: '3 apps start with Windows', evidence: 'OneDrive, Spotify and Teams start at sign-in.', fix: 'Turn off the ones you do not need in Task Manager > Startup apps.' }],
}

const BRIEF: MorningBrief = {
  date: '2026-03-10', generated_at: at(-1), complete: true,
  sections: {
    calendar: { status: 'ok', events: AGENDA_EVENTS, next_free: { start: today('10:30'), end: today('12:30'), minutes: 120 } },
    mail: { status: 'ok', total: 37, counts: MAIL.counts, important: MAIL.messages.filter((m) => m.class === 'important').map(({ sender, subject }) => ({ sender, subject })) },
    usage: { status: 'ok', today_usd: 0.42, today_requests: 63, week_usd: 3.18, budget_status: 'ok' },
    health: { status: 'ok', level: 'info', warnings: [] },
    watches: {
      status: 'ok',
      followup_due: [{ id: 2, label: 'Invoice 1042 from Acme Print' }],
      replies: [{ id: 1, label: 'Senior designer at Lumen Labs', category: 'interview', sender: 'Dana at Lumen Labs' }],
    },
  },
}

const BRIEF_SUMMARY = [
  'Good morning, Sam. Four meetings today, with your longest focus block from 10:30 to 12:30. ',
  'Priya needs your sign-off on the Q3 slides before noon, and Lumen Labs replied about a portfolio interview. ',
  'Acme Print has not answered about invoice 1042 yet, so a follow-up is due. Your laptop is healthy and AI spend is well under budget.',
]

const SCREEN_TIME: AppUsageSummary = {
  available: true, reason: null, period: 'day', screen_time_s: 5 * 3600 + 42 * 60,
  apps: [
    { app: 'Visual Studio Code', seconds: 7_920, share: 0.386, sessions: 14 },
    { app: 'Google Chrome', seconds: 5_340, share: 0.26, sessions: 31 },
    { app: 'Figma', seconds: 3_180, share: 0.155, sessions: 6 },
    { app: 'Slack', seconds: 1_860, share: 0.091, sessions: 22 },
    { app: 'AtomCrew', seconds: 1_140, share: 0.056, sessions: 9 },
    { app: 'Spotify', seconds: 600, share: 0.029, sessions: 2 },
    { app: 'File Explorer', seconds: 480, share: 0.023, sessions: 11 },
  ],
  days: [
    ['2026-03-04', 6.1], ['2026-03-05', 7.4], ['2026-03-06', 5.2], ['2026-03-07', 2.3],
    ['2026-03-08', 1.6], ['2026-03-09', 6.8], ['2026-03-10', 5.7],
  ].map(([date, hours]) => ({ date: date as string, seconds: Math.round((hours as number) * 3600) })),
}

const NO_USAGE = { calls: 0, tool_errors: 0, failures: 0, denied: 0, approved: 0, busy_s: 0, last_call_at: null }

function extension(view: Partial<ExtensionView> & Pick<ExtensionView, 'id' | 'name' | 'description' | 'tools'>): ExtensionView {
  return {
    version: '1.0.0', publisher: 'AtomCrew', builtin: true, enabled: true, state: 'running', last_error: null,
    recent_crashes: 0, missing_secrets: [], full_trust: false, ui_slot: null, permissions: [], secrets: [], usage: NO_USAGE,
    ...view,
  }
}

const PERMISSIONS = {
  files: { id: 'files.read', label: 'Read files you choose', description: 'Only the folders you pick in Settings.', risk: 'medium' },
  network: { id: 'network', label: 'Use the internet', description: 'Talks to the service it connects.', risk: 'low' },
  mail: { id: 'mail.read', label: 'Read your mail', description: 'Subjects and snippets, with login codes removed.', risk: 'high' },
} as const

const EXTENSIONS: ExtensionsOverview = {
  available: true, reason: null, problems: [],
  extensions: [
    extension({ id: 'files', name: 'Files', description: 'Find, read and summarise documents on this computer.', tools: ['search_files', 'read_document'], permissions: [PERMISSIONS.files], usage: { ...NO_USAGE, calls: 412, approved: 3, busy_s: 96, last_call_at: epoch(-12) } }),
    extension({ id: 'google', name: 'Google Workspace', description: 'Mail, Calendar and Drive, with approval before anything is sent.', tools: ['read_mail', 'send_email', 'create_calendar_event', 'list_events'], permissions: [PERMISSIONS.mail, PERMISSIONS.network], usage: { ...NO_USAGE, calls: 238, approved: 17, denied: 2, busy_s: 140, last_call_at: epoch(-2) } }),
    extension({ id: 'web', name: 'Web research', description: 'Searches the web and reads pages to answer questions.', tools: ['web_search', 'read_page'], permissions: [PERMISSIONS.network], secrets: [{ name: 'TAVILY_API_KEY', description: 'Search API key', set: true }], usage: { ...NO_USAGE, calls: 156, busy_s: 210, last_call_at: epoch(-90) } }),
    extension({ id: 'notion-sync', name: 'Notion notes', version: '0.4.2', publisher: 'Community', builtin: false, description: 'Saves meeting notes and action items to a Notion page.', tools: ['save_note', 'list_pages'], ui_slot: 'radial', permissions: [PERMISSIONS.network], secrets: [{ name: 'NOTION_TOKEN', description: 'Integration token', set: true }], usage: { ...NO_USAGE, calls: 41, approved: 41, busy_s: 22, last_call_at: epoch(-1_300) } }),
    extension({ id: 'weather', name: 'Weather', version: '1.2.0', publisher: 'Community', builtin: false, description: 'Current weather and forecasts for any city.', tools: ['get_weather'], permissions: [PERMISSIONS.network], usage: { ...NO_USAGE, calls: 27, busy_s: 6, last_call_at: epoch(-2_000) } }),
    extension({ id: 'spotify-control', name: 'Music control', version: '0.2.0', publisher: 'Community', builtin: false, enabled: false, state: 'stopped', description: 'Play, pause and queue songs in the desktop player.', tools: ['play', 'pause', 'queue'], permissions: [PERMISSIONS.network] }),
  ],
}

const REGISTRY: RegistryOverview = {
  available: true, reason: null,
  entries: [
    { id: 'github-issues', name: 'GitHub issues', version: '1.1.0', publisher: 'Community', description: 'Lists, opens and comments on issues, with approval before posting.', size: 48_200, permissions: [PERMISSIONS.network], full_trust: false, installed_version: null, builtin: false, update_available: false },
    { id: 'todoist', name: 'Tasks', version: '0.9.3', publisher: 'Community', description: 'Adds and completes tasks in your to-do list.', size: 31_900, permissions: [PERMISSIONS.network], full_trust: false, installed_version: null, builtin: false, update_available: false },
    { id: 'weather', name: 'Weather', version: '1.3.0', publisher: 'Community', description: 'Current weather and forecasts for any city.', size: 12_400, permissions: [PERMISSIONS.network], full_trust: false, installed_version: '1.2.0', builtin: false, update_available: true },
  ],
}

const SETTING_VALUES = {
  groq_model: 'qwen/qwen3-32b', default_timezone: 'Europe/Lisbon', usage_budget_weekly_usd: 10, usage_budget_monthly_usd: 35,
  scheduler_enabled: true, search_folders: ['C:\\Users\\Sam\\Documents', 'C:\\Users\\Sam\\Desktop', 'D:\\Projects'],
  google_client_id: '1234567890-sample.apps.googleusercontent.com',
}

const SETTINGS: SettingsView = {
  values: SETTING_VALUES, effective: SETTING_VALUES,
  keys: { groq: 'set', tavily: 'set', openai: 'not_set', anthropic: 'set', google: 'set' },
  first_run_complete: true, data_dir: 'C:\\Users\\Sam\\.atomcrew', config_file: 'C:\\Users\\Sam\\.atomcrew\\config.toml',
  restart_required: false,
}

const FAST: FastAnswer = {
  math: null,
  apps: [{ id: 'a1', name: 'Calculator' }],
}

function sse(frames: unknown[]): string {
  return frames.map((frame) => `data: ${JSON.stringify(frame)}\n\n`).join('')
}

type Handler = () => unknown

/** `METHOD /path` (below `API_PREFIX`) to its sample answer. A string answer is sent as a Server-Sent Events body. */
const ROUTES: Record<string, Handler> = {
  'GET /settings': () => SETTINGS,
  'GET /integrations/google/status': () => ({ configured: true, connected: true }),
  'GET /chat/threads': () => ({ threads: THREADS }),
  'GET /chat/history/sample-launch-plan': () => HISTORY,
  'GET /notifications': () => ({ notifications: [] }),
  'GET /brief': () => BRIEF,
  'GET /brief/summary': () => sse([...BRIEF_SUMMARY.map((text) => ({ type: 'text', text })), { type: 'done' }]),
  'GET /calendar/agenda': () => AGENDA,
  'GET /health/report': () => HEALTH,
  'GET /search/status': () => SEARCH_STATUS,
  'GET /search/files': () => SEARCH_FILES,
  'GET /search/understand': () => SEARCH_INTENT,
  'GET /search/content': () => ({ available: true, reason: null, results: [] }),
  'GET /mail/triage': () => MAIL,
  'GET /mail/digest': () => MAIL,
  'GET /mail/codes': () => ({ connected: true, codes: MAIL_CODES }),
  'GET /watches': () => ({ watches: WATCHES }),
  'GET /watches/suggestions': () => ({ connected: true, suggestions: WATCH_SUGGESTIONS }),
  'GET /app-usage/summary': () => SCREEN_TIME,
  'GET /extensions': () => EXTENSIONS,
  'GET /extensions/registry': () => REGISTRY,
  'POST /fast/parse': () => FAST,
}

/** The sample answer for a request, or `undefined` when the fixtures have none. */
export function sampleResponse(method: string, path: string): unknown {
  return ROUTES[`${method} ${path}`]?.()
}
