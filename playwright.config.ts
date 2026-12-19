import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:4331/mooncake-ui-showcase/'
export default defineConfig({
  testDir: 'tests',
  workers: 2,
  use: {baseURL, trace: 'retain-on-failure'},
  projects: ['chromium', 'webkit'].map(name => ({name, use: {browserName: name as 'chromium' | 'webkit'}})),
  webServer: {command: 'npm run preview -- --host 127.0.0.1 --port 4331 --ignore-lock', url: baseURL},
})
