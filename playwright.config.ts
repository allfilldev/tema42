import { defineConfig, devices } from '@playwright/test'

/**
 * Uji e2e Braga Juice (PRD 14). Jalan di build produksi: `pnpm build && pnpm test:e2e`.
 * Server dinyalakan otomatis di port 3200, atau pakai server yang sudah jalan lewat E2E_URL.
 */
const PORT = 3200
const URL = process.env.E2E_URL ?? `http://127.0.0.1:${PORT}`

export default defineConfig({
  testDir: 'tests/e2e',
  // Satu worker: tiap uji memakai IndexedDB dan BroadcastChannel sendiri, tapi beberapa browser bersamaan membuat timer dan animasi tersendat.
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list']],
  timeout: 45_000,
  expect: { timeout: 7_000 },
  use: {
    baseURL: URL,
    locale: 'id-ID',
    timezoneId: 'Asia/Jakarta',
    trace: 'retain-on-failure',
    acceptDownloads: true,
  },
  projects: [{ name: 'tablet', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } }],
  webServer: process.env.E2E_URL
    ? undefined
    : { command: `pnpm start -p ${PORT} -H 127.0.0.1`, url: URL, reuseExistingServer: true, timeout: 60_000 },
})
