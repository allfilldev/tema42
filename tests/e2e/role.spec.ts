/** Role kasir dan owner (Milestone 1). */
import { expect, masuk, PIN_OWNER, tabel, test } from './bantu'

test('kasir: hanya halaman operasional, halaman owner dialihkan', async ({ page }) => {
  await masuk(page)
  const nav = page.getByRole('navigation', { name: 'Menu utama' })
  await expect(nav.getByRole('link', { name: 'Pesanan' })).toBeVisible()
  await expect(nav.getByRole('link', { name: 'Laporan' })).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Owner', exact: true })).toHaveCount(0)
  await expect(page.getByText('Wulan, shift 1')).toBeVisible()

  for (const rute of ['/owner', '/owner/akun', '/kasir/laporan']) {
    await page.goto(rute)
    await expect(page).toHaveURL(/\/kasir$/)
  }
  await expect(page.getByText('Halaman ini khusus owner.')).toBeVisible()

  // Info kasir: tanpa Data dan pengaturan.
  await page.goto('/kasir/info')
  await expect(page.getByRole('button', { name: 'Tutup shift' }).or(page.getByRole('link', { name: 'Tutup shift' }))).toBeVisible()
  await expect(page.getByRole('button', { name: 'Unduh cadangan' })).toHaveCount(0)
  await expect(page.getByRole('switch')).toHaveCount(0)
})

test('owner: melihat semua, panel owner, menambah kasir yang lalu bisa masuk dan membuka shift', async ({ page }) => {
  await masuk(page, { pin: PIN_OWNER })
  // Data demo punya shift terbuka: owner masuk ke kasir dan melihat Laporan serta tombol Owner.
  await expect(page).toHaveURL(/\/kasir$/)
  await expect(page.getByRole('navigation', { name: 'Menu utama' }).getByRole('link', { name: 'Laporan' })).toBeVisible()
  await page.getByRole('link', { name: 'Owner', exact: true }).click()
  await expect(page).toHaveURL(/\/owner$/)
  await expect(page.getByRole('heading', { name: 'Ringkasan hari ini' })).toBeVisible()

  await page.getByRole('navigation', { name: 'Menu owner' }).getByRole('link', { name: 'Akun' }).click()
  await page.getByRole('button', { name: 'Tambah akun' }).click()
  await page.getByLabel('Nama akun').fill('Rani')
  await expect(page.getByRole('button', { name: 'Atur PIN dulu' })).toBeDisabled()
  await page.getByRole('button', { name: 'Atur PIN', exact: true }).click()
  const dialog = page.getByRole('dialog')
  for (const d of '56785678') await dialog.getByRole('button', { name: d, exact: true }).click()
  await page.getByRole('button', { name: 'Buat akun' }).click()
  await expect(page.getByText('Akun Rani dibuat.')).toBeVisible()
  const rani = (await tabel<{ nama: string; role: string; aktif: boolean }>(page, 'akun')).find((a) => a.nama === 'Rani')
  expect(rani).toMatchObject({ role: 'kasir', aktif: true })

  // Rani masuk di tab baru (sesi per tab) setelah shift Wulan ditutup.
  await page.goto('/kasir/tutup-shift')
  await page.getByRole('button', { name: 'Total langsung' }).click()
  await page.getByRole('button', { name: '0', exact: true }).click()
  await page.getByRole('button', { name: '000', exact: true }).click()
  await page.getByRole('button', { name: '1', exact: true }).click()
  await page.getByRole('button', { name: 'Tutup shift' }).click()
  await expect(page).toHaveURL(/\/$/)
  // Tunggu transaksi tutup shift selesai sebelum memuat ulang halaman.
  await expect.poll(async () => (await tabel<{ ditutupPada?: number }>(page, 'shift')).every((s) => s.ditutupPada)).toBe(true)

  await masuk(page, { pin: '5678' })
  await expect(page).toHaveURL(/buka-shift/)
  await expect(page.getByText(/shift 2, Rani$/)).toBeVisible()
  await expect(page.getByRole('group', { name: 'Kasir' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Buka shift' }).click()
  await expect(page).toHaveURL(/\/kasir$/)
  await expect(page.getByText('Rani, shift 2')).toBeVisible()
  const shift = (await tabel<{ kasir: string; akunId?: string; dibukaPada: number }>(page, 'shift')).sort((a, b) => b.dibukaPada - a.dibukaPada)[0]
  expect(shift.kasir).toBe('Rani')
  expect(shift.akunId).toBeTruthy()
})

test('PIN salah tidak masuk; akun nonaktif tidak bisa masuk', async ({ page }) => {
  await masuk(page, { pin: PIN_OWNER })
  await page.goto('/owner/akun')
  await page.getByRole('button', { name: /^Wulan/ }).click()
  await page.getByRole('switch', { name: 'Akun aktif' }).click()
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByText('Akun Wulan disimpan.')).toBeVisible()

  await page.evaluate(() => sessionStorage.clear())
  await page.goto('/')
  for (const d of '1234') await page.getByRole('button', { name: d, exact: true }).click()
  await expect(page.getByText('PIN salah. Coba lagi.')).toBeVisible()
  await expect(page.getByRole('button', { name: /^Masuk sebagai/ })).toHaveCount(0)
})

test('kasir tidak bisa membuka halaman data dan usaha owner', async ({ page }) => {
  await masuk(page)
  for (const rute of ['/owner/data', '/owner/usaha', '/owner/menu']) {
    await page.goto(rute)
    await expect(page).toHaveURL(/\/kasir$/)
  }
})
