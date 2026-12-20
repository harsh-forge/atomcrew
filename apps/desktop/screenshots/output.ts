import { mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

import type { Page } from '@playwright/test'

/** Where the screenshots go, set by environment variables:
 *  - SCREENSHOT_DPR: device pixel ratio of the capture (default 2).
 *  - SITE_DIR: the website copies, 1440x900 CSS px (default site/src/assets/screenshots). SITE_SCALE=device keeps the
 *    full DPR there too; the default `css` stores 1440x900 pixels so the files stay small.
 *  - MEDIA_DIR: optional; full-resolution copies (1440x900 x DPR) for videos, kept outside the repository. */
export const VIEWPORT = { width: 1440, height: 900 }
export const DPR = Number(process.env.SCREENSHOT_DPR ?? 2)

const SITE_DIR = resolve(process.env.SITE_DIR ?? join(import.meta.dirname, '..', '..', '..', 'site', 'src', 'assets', 'screenshots'))
const SITE_SCALE = process.env.SITE_SCALE === 'device' ? 'device' : 'css'
const MEDIA_DIR = process.env.MEDIA_DIR ? resolve(process.env.MEDIA_DIR) : null

function save(dir: string, name: string, png: Buffer): void {
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, `${name}.png`), png)
}

/** Writes `<name>.png` to the site folder and, when MEDIA_DIR is set, a full-resolution copy there. */
export async function capture(page: Page, name: string): Promise<void> {
  save(SITE_DIR, name, await page.screenshot({ scale: SITE_SCALE, animations: 'allow' }))
  if (MEDIA_DIR) save(MEDIA_DIR, name, await page.screenshot({ scale: 'device', animations: 'allow' }))
}
