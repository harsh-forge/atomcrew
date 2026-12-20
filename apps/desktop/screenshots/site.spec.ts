/* Website screenshots of the desktop UI with fictional sample data (docs/DESKTOP.md, "Website screenshots"). */
import { expect, type Page, test } from '@playwright/test'

import { NOW } from './fixtures'
import { capture, DPR, VIEWPORT } from './output'
import { useSampleApp } from './shell'

/** Lets entrance animations, the 3D core and streamed text settle before a capture. */
const SETTLE_MS = 1500

test.use({ viewport: VIEWPORT, deviceScaleFactor: DPR, colorScheme: 'dark', timezoneId: 'UTC', locale: 'en-GB' })

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(NOW)
  await useSampleApp(page)
  await page.goto('/')
  await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible()
})

async function open(page: Page, label: string): Promise<void> {
  const nav = page.getByRole('navigation', { name: 'Main' })
  const link = nav.getByRole('button', { name: label, exact: true })
  if (!(await link.isVisible())) await nav.getByRole('button', { name: 'More' }).click()
  await link.click()
  await expect(link).toHaveAttribute('aria-current', 'page')
}

async function settle(page: Page): Promise<void> {
  await page.evaluate(() => document.fonts.ready)
  await page.mouse.move(VIEWPORT.width - 4, VIEWPORT.height - 4) // no hover highlight
  await page.waitForTimeout(SETTLE_MS)
}

test('home', async ({ page }) => {
  await expect(page.getByTestId('core-3d').locator('canvas')).toBeVisible()
  await settle(page)
  await capture(page, 'home')
})

const PANELS = [
  ['chat', 'Chat', 'Needs your approval'],
  ['brief', 'Brief', 'Acme Print'],
  ['mail', 'Mail', 'Q3 slides'],
  ['watches', 'Watches', 'Lumen Labs'],
  ['extensions', 'Extensions', 'Notion notes'],
  ['screen-time', 'Screen time', 'Figma'],
  ['settings', 'Settings', 'Appearance'],
] as const

for (const [name, label, sample] of PANELS) {
  test(name, async ({ page }) => {
    await open(page, label)
    await expect(page.getByText(sample).first()).toBeVisible()
    await settle(page)
    await capture(page, name)
  })
}

test('search', async ({ page }) => {
  await open(page, 'Search')
  await page.getByRole('searchbox', { name: 'Search' }).fill('q3 report pdf')
  await expect(page.getByText('Q3-report-final.pdf').first()).toBeVisible()
  await settle(page)
  await capture(page, 'search')
})

test('command-palette', async ({ page }) => {
  await settle(page)
  await page.keyboard.press('Control+k')
  await page.keyboard.type('cal')
  await expect(page.getByText('Calculator')).toBeVisible()
  await settle(page)
  await capture(page, 'command-palette')
})
