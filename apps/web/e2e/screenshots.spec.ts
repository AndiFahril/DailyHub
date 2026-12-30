import { test, expect } from './fixture'
import type { AxeResults } from 'axe-core'
import { resolve } from 'node:path'

const out = resolve('../../docs/screenshots')

for (const mode of ['light', 'dark'] as const) {
  test('verifikasi visual & screenshot · ' + mode, async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })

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
    const uiCheck = await page.evaluate(() => {
      const html = document.documentElement
      const body = getComputedStyle(document.body)
      const side = getComputedStyle(document.querySelector('aside.side')!)
      const top = getComputedStyle(document.querySelector('header.top')!)
      const hero = getComputedStyle(document.querySelector('.metric-balance')!)
      const marker = getComputedStyle(document.querySelector('.nav-item.active')!, '::before')
      const metaTheme = document.querySelector('meta[name="theme-color"]')!.getAttribute('content')
      const loaded = Array.from(document.fonts)
        .filter((f) => f.status === 'loaded')
        .map((f) => f.family.replace(/['"]/g, ''))
      return {
        bodyFont: body.fontFamily,
        bg: getComputedStyle(html).backgroundColor,
        ink: getComputedStyle(html).color,
        sideBg: side.backgroundColor,
        sideFilter: side.backdropFilter,
        topFilter: top.backdropFilter,
        heroBg: hero.backgroundImage,
        markerBg: marker.backgroundColor,
        metaTheme,
        staleClass: html.classList.contains('vt-switching') || html.classList.contains('theme-changing'),
        ibmLoaded: loaded.includes('IBM Plex Sans'),
      }
    })
    expect(uiCheck.ibmLoaded).toBe(true)
    expect(uiCheck.bodyFont).toContain('IBM Plex Sans')
    expect(uiCheck.sideFilter).toBe('none')
    expect(uiCheck.topFilter).toBe('none')
    expect(uiCheck.heroBg).toContain('linear-gradient')
    expect(uiCheck.markerBg).toBe('rgb(249, 214, 1)')
    expect(uiCheck.staleClass).toBe(false)
    if (mode === 'light') {
      expect(uiCheck.bg).toBe('rgb(245, 247, 252)')
      expect(uiCheck.sideBg).toBe('rgb(255, 255, 255)')
      expect(uiCheck.ink).toBe('rgb(16, 28, 53)')
      expect(uiCheck.metaTheme?.toLowerCase()).toBe('#f5f7fc')
    } else {
      expect(uiCheck.bg).toBe('rgb(8, 15, 30)')
      expect(uiCheck.sideBg).toBe('rgb(13, 22, 41)')
      expect(uiCheck.ink).toBe('rgb(241, 245, 255)')
      expect(uiCheck.metaTheme?.toLowerCase()).toBe('#080f1e')
    }
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
    await page.screenshot({ path: resolve(out, `dashboard-${mode}-1440.png`) })

    // Toggle sidebar collapse & expand
    await page.getByRole('button', { name: 'Ciutkan sidebar', exact: true }).click()
    await expect(page.locator('.shell.compact')).toBeVisible()
    await page.getByRole('button', { name: 'Perluas sidebar', exact: true }).click()
    await expect(page.locator('.shell.compact')).toHaveCount(0)

    // Drawer Pengingat
    await page.getByRole('button', { name: 'Pengingat', exact: true }).click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)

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

    // Quick Utilities + axe WCAG AA + modal & subpage click-through
    await page.goto('/#/utilities')
    await expect(page.locator('main h1')).toContainText('Quick Utilities')
    await page.addScriptTag({ path: resolve('../../node_modules/axe-core/axe.min.js') })
    const utilViolations = await page.evaluate(async () => {
      const axe = (window as unknown as { axe: { run: (opt: object) => Promise<AxeResults> } }).axe
      return (
        await axe.run({
          runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
        })
      ).violations.map((x) => [x.id, x.nodes.slice(0, 3).map((n) => [n.target, n.failureSummary])])
    })
    expect(utilViolations).toEqual([])
    await page.getByRole('button', { name: /QR Code/ }).click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await page.getByRole('button', { name: /Color Picker/ }).click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await page.getByRole('button', { name: /Password Generator/ }).click()
    await expect(page.locator('main h1')).toContainText('Password Generator')
    await page.locator('main .util-back').click()
    await expect(page.locator('main h1')).toContainText('Quick Utilities')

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
    expect(errors).toEqual([])
  })
}
