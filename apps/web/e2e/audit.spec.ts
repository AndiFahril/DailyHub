import { test, expect } from './fixture'
import type { AxeResults } from 'axe-core'
import { resolve } from 'node:path'
for (const dark of [false, true]) {
  test('WCAG A dan AA pada 5 halaman · ' + (dark ? 'gelap' : 'terang'), async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    await expect(page.locator('.w-summary')).toBeVisible()
    if (dark) {
      await page.goto('/#/pengaturan')
      await page.getByRole('button', { name: 'Gelap', exact: true }).click()
      await expect(page.locator('html')).toHaveClass('dark')
    }
    await page.addScriptTag({ path: resolve('../../node_modules/axe-core/axe.min.js') })
    for (const [i, route] of ['/', '/keuangan', '/kalender', '/catatan', '/pengaturan'].entries()) {
      await page.goto('/#' + route)
      await expect(page.locator('main h1')).toContainText(
        ['Dashboard', 'Keuangan', 'Kalender', 'Catatan', 'Pengaturan'][i],
      )
      const results = await page.evaluate(async () => {
        const axe = (window as unknown as { axe: { run: (opt: object) => Promise<AxeResults> } }).axe
        return (
          await axe.run({
            runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
          })
        ).violations.map((x) => [x.id, x.nodes.slice(0, 4).map((n) => [n.target, n.failureSummary])])
      })
      if (results.length) console.log(route, JSON.stringify(results))
      expect.soft(results).toEqual([])
      if (process.env.LL_AUDIT)
        await page.screenshot({ path: 'test-results/qa/' + (dark ? 'dark' : 'view') + i + '.png' })
    }
  })
}
