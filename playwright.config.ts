import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:4331/mooncake-ui-showcase/'
export default defineConfig({
  testDir: 'tests',
  workers: 2,
  use: {baseURL, trace: 'retain-on-failure'},
  projects: [
    {name:'chromium', use:{
      browserName:'chromium',
      // Match desktop Chrome's GPU path on macOS instead of emulating GLES in SwiftShader.
      launchOptions: process.platform === 'darwin' ? {args:['--enable-gpu','--use-angle=metal']} : {},
    }},
    {name:'webkit', use:{browserName:'webkit'}},
  ],
  webServer: {command: 'npm run preview -- --host 127.0.0.1 --port 4331 --ignore-lock', url: baseURL},
})
