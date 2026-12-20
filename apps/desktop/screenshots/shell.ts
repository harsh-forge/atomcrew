import type { Page, Route } from '@playwright/test'

import { API_PREFIX, sampleResponse } from './fixtures'

/** A stand-in for the Tauri shell and the local backend, so the production build renders like the installed app.
 *  Nothing here talks to a real backend, keychain or mailbox. */

/** Same origin as `vite preview`: the app's API client builds `<baseUrl>/api/v1`, so no CORS is involved. */
const FAKE_BACKEND_URL = API_PREFIX.replace(/\/api\/v1$/, '')

/** Injected before the app loads: `isTauri()` becomes true and every shell command gets a ready answer. */
function fakeTauriShell(backendUrl: string): void {
  const answers: Record<string, unknown> = {
    app_info: { version: '0.2.0', os: 'windows' },
    backend_status: { state: 'ready', baseUrl: backendUrl, token: 'screenshot-token' },
    update_check: { state: 'upToDate', current: '0.2.0' },
    'plugin:app|version': '0.2.0',
  }
  let nextId = 1
  const w = window as unknown as Record<string, unknown>
  w.isTauri = true
  w.__TAURI_EVENT_PLUGIN_INTERNALS__ = { unregisterListener: () => {} }
  w.__TAURI_INTERNALS__ = {
    metadata: { currentWindow: { label: 'main' }, currentWebview: { label: 'main' } },
    transformCallback: () => nextId++,
    unregisterCallback: () => {},
    convertFileSrc: (path: string) => path,
    invoke: async (cmd: string) => (cmd === 'plugin:event|listen' ? nextId++ : answers[cmd] ?? null),
  }
  // No splash, no startup sound; the chat opens the sample conversation.
  localStorage.setItem('agentos.appearance', JSON.stringify({ splash: false, sound: false }))
  localStorage.setItem('desktop.activeThread', 'sample-launch-plan')
}

async function answer(route: Route): Promise<void> {
  const request = route.request()
  const url = new URL(request.url())
  const body = sampleResponse(request.method(), url.pathname.slice(API_PREFIX.length))
  if (body === undefined) {
    console.warn(`[screenshots] no sample data for ${request.method()} ${url.pathname}${url.search}`)
    await route.fulfill({ status: 404, json: { detail: 'Not in the screenshot fixtures' } })
  } else if (typeof body === 'string') {
    await route.fulfill({ status: 200, contentType: 'text/event-stream', body })
  } else {
    await route.fulfill({ status: 200, json: body })
  }
}

/** Fakes the shell and serves the sample data for every API call of `page`. */
export async function useSampleApp(page: Page): Promise<void> {
  await page.addInitScript(fakeTauriShell, FAKE_BACKEND_URL)
  await page.route(`**${API_PREFIX}/**`, answer)
}
