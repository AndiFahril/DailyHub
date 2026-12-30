import { test, expect } from './fixture'
import type { Page } from '@playwright/test'
import type { AxeResults } from 'axe-core'
import { resolve } from 'node:path'
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
for (const mode of ['light', 'dark'] as const) {
  test('ponsel 375 px, luapan dan dialog · ' + mode, async ({ page }) => {
    await page.emulateMedia({ colorScheme: mode, reducedMotion: 'reduce' })
    await page.setViewportSize({ width: 375, height: 812 })
    for (const [i, route] of ['/', '/keuangan', '/kalender', '/catatan', '/pengaturan'].entries()) {
      await page.goto('/#' + route)
      await expect(page.locator('main h1')).toContainText(
        ['Selamat', 'Keuangan', 'Kalender', 'Catatan', 'Pengaturan'][i],
      )
      await page.evaluate(() => document.fonts.ready)
      const overflow = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth])
      expect.soft(overflow[0], route).toBeLessThanOrEqual(overflow[1] + 1)
      if (process.env.LL_AUDIT)
        await page.screenshot({ path: 'test-results/qa/mobile-' + mode + i + '.png' })
    }
    await page.addScriptTag({ path: resolve('../../node_modules/axe-core/axe.min.js') })
    for (const name of ['Transaksi', 'Kegiatan', 'Tugas', 'Catatan']) {
      await button(page, 'Tambah').click()
      await button(page, 'Tambah ' + name).click()
      const dialog = page.getByRole('dialog')
      await expect(dialog.locator('.extras')).toBeVisible()
      const width = await dialog.evaluate((el) => el.scrollWidth - el.clientWidth)
      expect.soft(width, name).toBeLessThanOrEqual(1)
      if (process.env.LL_AUDIT)
        await page.screenshot({ path: 'test-results/qa/mobile-' + mode + name + '.png' })
      await button(page, 'Detail lainnya').click()
      const extra = await dialog.evaluate((el) => el.scrollWidth - el.clientWidth)
      expect.soft(extra, name + ' detail').toBeLessThanOrEqual(1)
      const violations = await page.evaluate(async () => {
        const axe = (window as unknown as { axe: { run: (opt: object) => Promise<AxeResults> } }).axe
        return (
          await axe.run({
            runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
          })
        ).violations.map((x) => [x.id, x.nodes.slice(0, 2).map((n) => n.target)])
      })
      expect.soft(violations, name).toEqual([])
      await page.keyboard.press('Escape')
      await expect(dialog).toHaveCount(0)
    }
  })
}
test('urutan catatan, folder, dan sematan', async ({ page }) => {
  await page.goto('/#/catatan')
  await page.locator('.folders summary').click()
  for (const path of ['.folders', '.note-grid']) {
    const items = page.locator(path + ' .sort-item')
    const first = items.first().locator('.handle')
    const name = await first.getAttribute('aria-label')
    await first.focus()
    await first.press('Space')
    await expect(page.locator('.drag-copy')).toBeVisible()
    await page.evaluate(
      () => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))),
    )
    await page.keyboard.press(path === '.folders' ? 'ArrowDown' : 'ArrowRight')
    await expect(items.nth(1)).toHaveAttribute('data-slot', 'true')
    await page.keyboard.press('Space')
    await expect(items.nth(1).locator('.handle')).toHaveAttribute('aria-label', name!)
    await expect(page.locator('.toast')).toContainText('Dipindahkan')
    await page.reload()
    await page.locator('.folders summary').click()
    await expect(items.nth(1).locator('.handle')).toHaveAttribute('aria-label', name!)
  }
  await button(page, 'Sematkan Rangkuman rapat produk').click()
  await expect(button(page, 'Lepas sematan Rangkuman rapat produk')).toBeVisible()
})

test('responsif 0 overflow pada 320, 393, 768, 1440 dan hamburger drawer', async ({ page }) => {
  const routes: [string, string][] = [
    ['/', 'Selamat'],
    ['/keuangan', 'Keuangan'],
    ['/kalender', 'Kalender'],
    ['/catatan', 'Catatan'],
    ['/kesehatan', 'Kesehatan'],
    ['/utilities', 'Quick Utilities'],
    ['/pengaturan', 'Pengaturan'],
  ]
  const viewports = [
    { width: 320, height: 568, mobile: true },
    { width: 393, height: 852, mobile: true },
    { width: 768, height: 1024, mobile: true },
    { width: 1440, height: 900, mobile: false },
  ]
  for (const vp of viewports) {
    await page.setViewportSize({ width: vp.width, height: vp.height })
    for (const [route, heading] of routes) {
      await page.goto('/#' + route)
      await expect(page.locator('main h1')).toContainText(heading)
      const [scrollW, innerW] = await page.evaluate(() => [
        document.documentElement.scrollWidth,
        window.innerWidth,
      ])
      expect.soft(scrollW, `${vp.width}px ${route}`).toBeLessThanOrEqual(innerW + 1)
    }
    if (vp.mobile) {
      await page.getByRole('button', { name: 'Buka menu navigasi' }).click()
      await expect(page.locator('aside.side.mobile-open')).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(page.locator('aside.side.mobile-open')).toHaveCount(0)
    } else {
      await expect(page.locator('aside.side')).toBeVisible()
      await expect(page.getByRole('button', { name: 'Buka menu navigasi' })).toBeHidden()
    }
  }
})
