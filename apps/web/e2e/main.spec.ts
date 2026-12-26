import { test, expect } from './fixture'
import type { Page } from '@playwright/test'
const btn = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
test('transaksi desimal persisten, hapus, urungkan dan ulangi', async ({ page }) => {
  await page.goto('/#/keuangan')
  await btn(page, 'Tambah').click()
  await page.getByRole('dialog').getByRole('button', { name: 'Tambah Transaksi', exact: true }).click()
  await page.getByRole('button', { name: 'Detail lainnya', exact: true }).click()
  await page.getByLabel('Judul transaksi').fill('Kopi E2E')
  await page.getByLabel('Nominal (Rp)').fill('16250.25')
  await btn(page, 'Simpan').click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.reload()
  await page.getByLabel('Cari transaksi').fill('Kopi E2E')
  const line = page.getByText('Kopi E2E', { exact: true })
  await expect(line).toBeVisible()
  await expect(page.getByText('−Rp 16.250,25')).toBeVisible()
  await line.click()
  page.once('dialog', (d) => d.accept())
  await btn(page, 'Hapus').click()
  await expect(line).toHaveCount(0)
  await page.locator('.toast').getByRole('button', { name: 'Urungkan' }).click()
  await expect(line).toBeVisible()
  await btn(page, 'Ulangi').click()
  await expect(line).toHaveCount(0)
})
test('klik tarik kegiatan lalu geser dan ubah durasinya', async ({ page }) => {
  await page.goto('/#/kalender')
  await btn(page, 'Hari').click()
  const grid = page.locator('.time-col')
  await expect(grid).toBeVisible()
  await expect(page.locator('.time-scroll')).toHaveJSProperty('scrollTop', 588)
  const box = (await grid.boundingBox())!
  const x = box.x + 60,
    y = box.y + 84 * 10.25
  async function drag(x: number, y: number, dx: number, dy: number) {
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + dx, y + dy, { steps: 12 })
    await page.mouse.up()
  }
  await drag(x, y, 0, 84)
  await expect(page.getByLabel('Jam mulai')).toHaveValue('10:15')
  await expect(page.getByLabel('Jam selesai')).toHaveValue('11:15')
  await page.getByLabel('Judul kegiatan').fill('Lokakarya E2E')
  await btn(page, 'Simpan').click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  const event = page.locator('.time-block').filter({ hasText: 'Lokakarya E2E' })
  await expect(event).toBeVisible()
  const b = (await event.boundingBox())!
  await drag(b.x + 50, b.y + 25, 0, 21)
  await expect(event).toContainText('10:30')
  const handle = (await event.locator('.resize').boundingBox())!
  await drag(handle.x + 30, handle.y + 4, 0, 21)
  await expect(event).toContainText('11:45')
})
test('tugas baru dan pindah kolom Kanban', async ({ page }) => {
  await page.goto('/#/catatan')
  await btn(page, 'Tambah').click()
  await btn(page, 'Tambah Tugas').click()
  await page.getByLabel('Judul tugas').fill('Riset E2E')
  await btn(page, 'Simpan').click()
  await btn(page, 'Kanban').click()
  const handle = btn(page, 'Pindah Riset E2E')
  await expect(handle).toBeVisible()
  const b = (await handle.boundingBox())!,
    dest = page.locator('[data-status="Doing"]'),
    d = (await dest.boundingBox())!
  await page.mouse.move(b.x + 7, b.y + 8)
  await page.mouse.down()
  await page.mouse.move(d.x + d.width / 2, d.y + 100, { steps: 22 })
  await page.mouse.up()
  await expect(dest).toContainText('Riset E2E')
  await page.reload()
  await btn(page, 'Kanban').click()
  await expect(dest).toContainText('Riset E2E')
})
test('ekspor JSON terenkripsi, pratinjau dan pemulihan utuh', async ({ page }) => {
  await page.goto('/#/pengaturan')
  await btn(page, 'Impor / Ekspor & cadangan').click()
  await page.getByLabel('Kata sandi cadangan').fill('a-very-long-sample')
  const p = page.waitForEvent('download')
  await btn(page, 'Ekspor JSON').click()
  const file = await p
  const path = await file.path()
  await page.getByLabel('Pilih berkas').setInputFiles({
    name: 'data.json',
    mimeType: 'application/json',
    buffer: await (await import('node:fs/promises')).readFile(path),
  })
  await expect(page.getByText('Pratinjau impor')).toBeVisible()
  await page.getByLabel('Pulihkan penuh').check()
  page.once('dialog', (d) => d.accept())
  await btn(page, 'Pulihkan cadangan').click()
  await expect(page.getByText('Impor berhasil')).toBeVisible()
})
test('catatan rich text tersimpan dan dapat dipulihkan dari sampah', async ({ page }) => {
  await page.goto('/#/catatan')
  await btn(page, 'Tambah').click()
  await btn(page, 'Tambah Catatan').click()
  await page.getByLabel('Judul catatan').fill('Catatan E2E')
  await page.getByLabel('Isi catatan').fill('Isi E2E')
  await expect(page.getByText('Tersimpan otomatis')).toBeVisible()
  await btn(page, 'Selesai').click()
  await page.reload()
  await page.getByText('Catatan E2E').click()
  await expect(page.getByLabel('Isi catatan')).toContainText('Isi E2E')
  page.once('dialog', (d) => d.accept())
  await btn(page, 'Hapus').click()
  await page.getByLabel('Bagian').selectOption('Sampah')
  await btn(page, 'Pulihkan').click()
  await page.getByLabel('Bagian').selectOption('Aktif')
  await expect(page.getByText('Catatan E2E')).toBeVisible()
})
test('akses layar kecil dan mode gelap', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Arus kas', exact: true })).toBeVisible()
  await page.goto('/#/pengaturan')
  await page.getByRole('button', { name: 'Gelap', exact: true }).click()
  await expect(page.locator('html')).toHaveClass('dark')
  for (const url of ['/', '/keuangan', '/kalender', '/catatan', '/pengaturan']) {
    await page.goto('/#' + url)
    await expect(page.locator('main h1')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
  }
})
test('widget disembunyikan, preferensi bertahan', async ({ page }) => {
  await page.goto('/')
  await btn(page, 'Atur widget').click()
  const checkbox = page.getByRole('checkbox', { name: 'Arus kas', exact: true })
  await checkbox.click()
  await expect(checkbox).not.toBeChecked()
  await btn(page, 'Tutup').click()
  await expect(page.locator('.w-flow')).toHaveCount(0)
  await page.reload()
  await expect(page.locator('.w-summary')).toBeVisible()
  await expect(page.locator('.w-flow')).toHaveCount(0)
})
test('impor CSV dan virtualisasi 10.001 transaksi', async ({ page }) => {
  await page.goto('/#/pengaturan')
  await btn(page, 'Impor / Ekspor & cadangan').click()
  const csv =
    'judul,jenis,nominal,waktu,dompet,kategori\n' +
    Array.from(
      { length: 10001 },
      (_, i) => 'Toko ' + i + ',Pengeluaran,2000,2025-02-03T10:05,Tunai,Belanja',
    ).join('\n')
  await page
    .getByLabel('Pilih berkas')
    .setInputFiles({ name: 'uji.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) })
  await btn(page, 'Konfirmasi impor').click({ timeout: 40000 })
  await expect(page.getByRole('dialog')).toHaveCount(0, { timeout: 40000 })
  await page.goto('/#/keuangan')
  await page.getByLabel('Cari transaksi').fill('Toko ')
  await expect(page.getByText('Transaksi (10001)')).toBeVisible()
  expect(await page.locator('.scroll-list .line').count()).toBeLessThan(50)
  await page.getByLabel('Cari transaksi').fill('Toko 10000')
  await expect(page.getByText('Toko 10000')).toBeVisible()
})
test('PIN bertahan setelah muat ulang', async ({ page }) => {
  await page.goto('/#/pengaturan')
  await page.getByLabel('PIN baru').fill('135790')
  await btn(page, 'Simpan PIN').click()
  await expect(btn(page, 'Kunci')).toBeVisible()
  await page.reload()
  await page.getByLabel('PIN aplikasi').fill('135790')
  await btn(page, 'Buka kunci').click()
  await expect(btn(page, 'Kunci')).toBeVisible()
})
test('PWA membuka ulang dashboard dan modul catatan saat luring', async ({ page, context }) => {
  await page.goto('/')
  await expect(page.locator('.w-summary')).toBeVisible()
  await expect
    .poll(() => page.evaluate(async () => !!(await navigator.serviceWorker.getRegistration())?.active), {
      timeout: 8000,
    })
    .toBe(true)
  await page.reload()
  await expect(page.locator('.w-summary')).toBeVisible()
  await page.context().unrouteAll({ behavior: 'wait' })
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Arus kas', exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'Catatan & Tugas' }).click()
  await btn(page, 'Tambah').click()
  await btn(page, 'Tambah Catatan').click()
  await expect(page.getByLabel('Isi catatan')).toBeVisible()
})
