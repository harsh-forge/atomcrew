import { defineConfig, devices } from '@playwright/test'

/** Website screenshots (not part of `test:e2e`): the production build in headless Chromium with a fake desktop
 *  shell and fictional sample data. Run: pnpm --filter desktop screenshots (options in screenshots/output.ts). */
const PORT = 4174

export default defineConfig({
  testDir: 'screenshots',
  timeout: 90_000,
  workers: 1,
  reporter: 'list',
  use: { baseURL: `http://127.0.0.1:${PORT}`, ...devices['Desktop Chrome'] },
  webServer: {
    command: `pnpm build && pnpm exec vite preview --host 127.0.0.1 --port ${PORT} --strictPort`,
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
})
