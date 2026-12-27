import { test, expect } from './fixture'
import { resolve } from 'node:path'

const out = resolve('../../docs/screenshots')

for (const mode of ['light', 'dark'] as const) {
  test('verifikasi visual & screenshot · ' + mode, async ({ page }) => {
    await page.emulateMedia({ colorScheme: mode, reducedMotion: 'reduce' })
    await page.setViewportSize({ width: 1440, height: 960 })
    await page.goto('/#/')
    await expect(page.locator('main h1')).toContainText('Selamat')

    if (mode === 'dark') {
      await page.locator('.profile').click()
      await page.getByRole('menuitemradio', { name: 'Gelap' }).click()
      await expect(page.locator('html')).toHaveClass(/dark/)
      await page.keyboard.press('Escape')
    } else {
      await page.locator('.profile').click()
      await page.getByRole('menuitemradio', { name: 'Terang' }).click()
      await page.keyboard.press('Escape')
    }

    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({ path: resolve(out, `dashboard-${mode}-1440.png`) })

    // Menu akun terbuka
    await page.locator('.profile').click()
    await expect(page.getByRole('menu', { name: 'Menu akun' })).toBeVisible()
    await page.screenshot({ path: resolve(out, `menu-akun-${mode}.png`) })
    await page.keyboard.press('Escape')

    // Keuangan
    await page.goto('/#/keuangan')
    await expect(page.locator('main h1')).toContainText('Keuangan')
    await page.screenshot({ path: resolve(out, `keuangan-${mode}.png`) })

    // Modal Tambah
    await page.getByRole('button', { name: 'Tambah', exact: true }).click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.screenshot({ path: resolve(out, `modal-tambah-${mode}.png`) })
    await page.keyboard.press('Escape')

    // Cek overflow 390px di semua halaman utama
    await page.setViewportSize({ width: 390, height: 844 })
    for (const route of ['/', '/keuangan', '/kalender', '/catatan', '/pengaturan', '/utilities']) {
      await page.goto('/#' + route)
      await page.evaluate(() => document.fonts.ready)
      const [scrollWidth, innerWidth] = await page.evaluate(() => [
        document.documentElement.scrollWidth,
        window.innerWidth,
      ])
      expect.soft(scrollWidth, `${mode} ${route}`).toBeLessThanOrEqual(innerWidth + 1)
    }
    await page.goto('/#/')
    await page.screenshot({ path: resolve(out, `dashboard-${mode}-390.png`) })
  })
}
