/**
 * App screenshots (1440 x 900 PNG) in src/assets/screenshots/<id>.png, made from the real desktop app. astro:assets
 * turns them into AVIF / WebP at several widths at build time. One list for the hero, the tour and the feature rows;
 * a missing file renders an empty frame and never breaks the build.
 */
import type { ImageMetadata } from 'astro'

const FILES = import.meta.glob<{ default: ImageMetadata }>('../assets/screenshots/*.png', { eager: true })

export const SCREENSHOT_SIZE = { width: 1440, height: 900 } as const

export interface Screenshot {
  id: ScreenshotId
  /** Short name for the tour tab. */
  label: string
  /** Undefined while the PNG is not in src/assets/screenshots/ yet. */
  image: ImageMetadata | undefined
  alt: string
  caption: string
}

export type ScreenshotId =
  | 'home'
  | 'chat'
  | 'search'
  | 'brief'
  | 'mail'
  | 'watches'
  | 'extensions'
  | 'screen-time'
  | 'settings'
  | 'command-palette'

const shot = (id: ScreenshotId, label: string, alt: string, caption: string): Screenshot => ({
  id,
  label,
  image: FILES[`../assets/screenshots/${id}.png`]?.default,
  alt,
  caption,
})

export const SCREENSHOTS: readonly Screenshot[] = [
  shot('home', 'Home', 'The Home screen: a greeting, the AI core, and Brief, Calendar and Health cards.',
    'Home: what today looks like at a glance, with the assistant one click away.'),
  shot('chat', 'Chat', 'The Chat page: one request handled by the files, calendar and mail agents, with the email waiting on an approval card.',
    'Chat: one assistant, several agents behind it. Actions wait for your approval.'),
  shot('search', 'Search', 'The Search page: file results listed as you type, with Open and Show in folder.',
    'Search: every file name on every drive, plus the contents of the folders you choose.'),
  shot('brief', 'Brief', 'The Morning Brief: a written summary above cards for today, mail, watches, AI spend and the computer.',
    'Morning Brief: meetings, mail, warnings and spending in one read.'),
  shot('mail', 'Mail', 'The Mail page: one-time codes on top, a summary, then Important and FYI lists.',
    'Mail: the past day sorted into Important and FYI, with a short summary.'),
  shot('watches', 'Watches', 'The Watches page: threads being watched for a reply, with suggestions below.',
    'Watches: know when someone replies, and get a follow-up draft when they do not.'),
  shot('screen-time', 'Screen time', 'The Screen time page: total time today and the top apps with their share.',
    'Screen time: where the hours went, per app, measured on your PC.'),
  shot('extensions', 'Extensions', 'The Extensions page: installed extensions with their state, tools and permissions.',
    'Extensions: every feature is one, each in its own process, permissions shown up front.'),
  shot('command-palette', 'Palette', 'The command palette open over the app with a typed query and matching results.',
    'Command palette: Ctrl+K for apps, pages, quick maths and "ask the agent".'),
  shot('settings', 'Settings', 'The Settings page: AI provider keys, preferences and search folders.',
    'Settings: keys go to the OS keychain; folders, model and budgets are yours to set.'),
]

export function screenshot(id: ScreenshotId): Screenshot {
  const found = SCREENSHOTS.find((s) => s.id === id)
  if (!found) throw new Error(`Unknown screenshot: ${id}`)
  return found
}
