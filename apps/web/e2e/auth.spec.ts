import { test, expect } from '@playwright/test'
import { randomUUID } from 'node:crypto'
test('daftar, onboarding, keluar, lalu masuk dengan kata sandi baru', async ({ page }) => {
  const email = randomUUID() + '@example.org'
  const password = 'Frasa khusus pengujian'
  await page.goto('/')
  await page.getByRole('button', { name: 'Buat akun baru' }).click()
  await page.getByLabel('Nama', { exact: true }).fill('Kirana')
  await page.getByLabel('Surel').fill(email)
  await page.getByLabel('Kata sandi', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Buat akun', exact: true }).click()
  await page.getByText('Muat data demo').click()
  await expect(page.locator('.w-flow .recharts-wrapper')).toBeVisible()
  await page.goto('/#/pengaturan')
  await page.getByText('Ganti kata sandi', { exact: true }).click()
  await page.getByLabel('Kata sandi sekarang').fill(password)
  await page.getByLabel('Kata sandi baru').fill(password + ' 2')
  await page.getByText('Simpan dan akhiri semua sesi').click()
  await page.getByLabel('Surel').fill(email)
  await page.getByLabel('Kata sandi', { exact: true }).fill(password + ' 2')
  await page.getByRole('button', { name: 'Masuk', exact: true }).click()
  await expect(page.locator('.w-flow .recharts-wrapper')).toBeVisible()
  await page.goto('/#/pengaturan')
  await page.getByRole('button', { name: 'Keluar dari akun' }).click()
  await expect(page.getByLabel('Surel')).toBeVisible()
})
