import { defineConfig } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
// Playwright sets FORCE_COLOR for its child processes.
delete process.env.NO_COLOR
const baseURL = 'http://127.0.0.1:4182'
export default defineConfig({
  testDir: 'e2e',
  timeout: 70000,
  expect: { timeout: 10000 },
  workers: 2,
  fullyParallel: true,
  retries: 0,
  reporter: 'list',
  use: {
    timezoneId: 'Asia/Makassar',
    locale: 'id-ID',
    viewport: { width: 1440, height: 960 },
    baseURL,
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
    screenshot: 'only-on-failure',
  },
  webServer: [
    {
      command: 'node ../api/dist/db/migrate.js && node ../api/dist/main.js',
      url: 'http://127.0.0.1:3182/ready',
      env: {
        NODE_ENV: 'test',
        HOST: '127.0.0.1',
        API_PORT: '3182',
        SMTP_URL: '',
        SMTP_FROM: '',
        TRUST_PROXY: 'true',
        LOG_LEVEL: 'error',
        MODE: 'multi-user',
        ORIGIN: baseURL,
        INVITE_CODE: '',
        DATABASE_URL: 'file:' + join(tmpdir(), randomUUID() + '_test.db'),
      },
    },
    {
      command: 'pnpm preview --host 127.0.0.1 --port 4182 --strictPort',
      url: baseURL,
      env: { API_PORT: '3182' },
    },
  ],
})
