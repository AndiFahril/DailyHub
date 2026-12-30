import { test, expect } from './fixture'

test('kesehatan: profil, katalog 100+ menu, catat makan, kebiasaan, berat badan, dan persistensi reload', async ({
  page,
}) => {
  await page.goto('/#/kesehatan')
  await expect(page.getByRole('heading', { name: 'Kesehatan', level: 1 })).toBeVisible()

  // 1. Simpan Profil (usia 20, Laki-laki, 170 cm, 72 kg, target 62 kg, Jarang olahraga) lewat modal Setting TDEE
  await page.getByRole('button', { name: 'Atur profil & TDEE' }).click()
  await page.getByLabel('Usia (tahun)').fill('20')
  await page.getByLabel('Jenis kelamin').selectOption('male')
  await page.getByLabel('Tinggi badan (cm)').fill('170')
  await page.getByLabel('Berat terkini (kg)').fill('72')
  await page.getByLabel('Berat tujuan (kg)').fill('62')
  await page.getByLabel('Tingkat aktivitas').selectOption('sedentary')
  await page.getByRole('button', { name: 'Simpan profil' }).click()

  await expect(page.getByText('Profil kesehatan tersimpan')).toBeVisible()
  await expect(page.getByText(/Estimasi TDEE: 2\.025 kkal/)).toBeVisible()
  await expect(page.getByText('0 / 1.688 kkal')).toBeVisible()

  // 2. Katalog Makanan langsung tampil lengkap (223 menu) + cari + catat
  await page.getByRole('button', { name: 'Katalog Makanan' }).click()
  await expect(page.getByText(/Katalog Makanan \(223 dari 223 menu\)/)).toBeVisible()
  await page.getByLabel('Cari katalog makanan').fill('Telur Ayam Rebus')
  await expect(page.getByText(/USDA FoodData Central/).first()).toBeVisible()
  await page.getByRole('button', { name: 'Catat', exact: true }).first().click()
  await page.getByRole('button', { name: 'Simpan', exact: true }).click()
  await expect(page.getByText('Catatan makan tersimpan')).toBeVisible()
  await expect(page.getByText(/75 \/ 1\.688 kkal/)).toBeVisible()

  // 3. Kebiasaan & Tidur
  await page.getByRole('button', { name: 'Kebiasaan & Tidur' }).click()
  await page.getByRole('button', { name: 'Tambah 1 gelas air' }).click()
  await expect(page.getByText(/0,25 L/)).toBeVisible()
  await page.getByLabel('Jam tidur').fill('23:30')
  await page.getByLabel('Jam bangun').fill('06:30')
  await page.getByLabel('Jumlah langkah hari ini').fill('6000')
  await page.getByRole('button', { name: 'Simpan tidur & aktivitas' }).click()
  await expect(page.getByText('Kebiasaan diperbarui')).toBeVisible()
  await expect(page.getByText(/7 jam · Ideal/)).toBeVisible()

  // 4. Catat Timbangan
  await page.getByRole('button', { name: 'Berat Badan' }).click()
  await page.getByLabel('Berat badan (kg)').fill('71.5')
  await page.getByRole('button', { name: 'Simpan timbangan' }).click()
  await expect(page.getByText('Berat badan dicatat')).toBeVisible()
  await expect(page.getByText('71.5 kg', { exact: true })).toBeVisible()

  // 5. Reload dan pastikan seluruh data tetap tersimpan di database
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Kesehatan', level: 1 })).toBeVisible()
  await expect(page.getByText(/75 \/ 1\.683 kkal/)).toBeVisible()
  await page.getByRole('button', { name: 'Kebiasaan & Tidur' }).click()
  await expect(page.getByText(/0,25 L/)).toBeVisible()
  await expect(page.getByText(/7 jam · Ideal/)).toBeVisible()
})
