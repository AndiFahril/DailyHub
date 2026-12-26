import { test as base, expect } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { toZonedTime } from 'date-fns-tz'
import { demoRows } from '@dailyhub/shared/demo'
import { defaults } from '@dailyhub/shared/domain/schema'
export const test = base.extend<{ problems: string[] }>({
  problems: [
    async ({ page }, use, info) => {
      const issues: string[] = []
      page.on('pageerror', (e) => issues.push(e.message))
      page.on('console', (msg) => {
        if (msg.type() === 'error' || msg.type() === 'warning') issues.push(msg.text())
      })
      const zone = 'Asia/Makassar'
      const headers = {
        'x-dailyhub': '1',
        'x-forwarded-for':
          '192.0.2.' + ((info.title.split('').reduce((num, c) => num + c.charCodeAt(0), 0) % 250) + 1),
      }
      const account = await page.request.post('/api/auth/register', {
        headers,
        data: {
          name: 'Putri',
          zone,
          password: 'Kata sandi pengujian',
          email: randomUUID() + '@example.org',
        },
      })
      expect(account.status()).toBe(200)
      const write = await page.request.post('/api/changes', {
        headers,
        data: {
          revision: 0,
          rows: demoRows([], toZonedTime(new Date(), zone), zone),
          prefs: { ...defaults, welcome: false, name: 'Putri' },
        },
      })
      expect(write.status()).toBe(200)
      await use(issues)
      expect(issues).toEqual([])
    },
    { auto: true },
  ],
})
export { expect }
