import { defineConfig } from '@playwright/test'
import { resolve } from 'node:path'

const dev = process.env.BM_E2E_DEV === '1'
const base = dev ? 5173 : 4173
const command = dev ? 'dev' : 'preview'
export default defineConfig({
  testDir: 'tests/e2e',
  outputDir: 'output/playwright/run-' + command,
  workers: 1,
  retries: 0,
  forbidOnly: true,
  use: {
    browserName: 'chromium',
    baseURL: `http://127.0.0.1:${base}`,
    launchOptions: {
      args: ['--disable-background-networking', '--disable-component-update',
        '--log-net-log=' + resolve('output/playwright/net-' + command + '.json')],
    },
  },
  webServer: [
    { command: 'npm run ' + command + ':hub', url: `http://127.0.0.1:${base}`, reuseExistingServer: false },
    { command: 'npm run ' + command + ':doc-a', url: `http://127.0.0.1:${base + 1}`, reuseExistingServer: false },
  ],
})
