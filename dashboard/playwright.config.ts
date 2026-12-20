import { defineConfig, devices } from '@playwright/test'
// Browser tests for the staff dashboard against the Vite dev server. The API is stubbed inside each test (no Worker, no network).
// First time on a machine: npx playwright install chromium
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  reporter: [['list']],
  use: { baseURL: 'http://127.0.0.1:5174', trace: 'off' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: { command: 'npx vite --host 127.0.0.1 --port 5174 --strictPort', url: 'http://127.0.0.1:5174', reuseExistingServer: !process.env.CI, timeout: 60_000 },
})
