/** Usaha, kanal, aturan, dan halaman Data owner (Milestone 4). */
import { readFile } from 'node:fs/promises'
import type { Page } from '@playwright/test'
import { expect, masuk, PIN_OWNER, test, ubin } from './bantu'

async function isiAngka(page: Page, label: string, n: number) {
  const el = page.getByLabel(label, { exact: true })
  await el.fill(String(n))
}

test('nama usaha, persen ojol, dan target stamp dari halaman Usaha dipakai kasir, struk, dan Login', async ({ page, context }) => {
  await masuk(page, { pin: PIN_OWNER })
  await page.goto('/owner/usaha')
  await page.getByLabel('Nama usaha').fill('Braga Juice Dago')
  // Kanal ojol bawaan nonaktif: aktifkan Ojol A dulu.
  await page.getByRole('switch', { name: 'Kanal Ojol A aktif' }).click()
  await isiAngka(page, 'Persen kenaikan Ojol A', 25)
  await isiAngka(page, 'Target stamp', 5)
  await page.getByRole('button', { name: 'Simpan usaha' }).click()
  await expect(page.getByText('Usaha dan aturan disimpan.')).toBeVisible()
  await expect(page.getByRole('banner')).toContainText('Braga Juice Dago')

  const kasir = await context.newPage()
  await masuk(kasir)
  await expect(kasir.getByRole('banner')).toContainText('Braga Juice Dago')
  await ubin(kasir, 'Mangga').click()
  await kasir.getByRole('group', { name: 'Kanal' }).getByRole('button', { name: 'Ojol A' }).click()
  // 14.000 naik 25% = 17.500
  await expect(kasir.getByText('Rp17.500').first()).toBeVisible()
  await kasir.getByRole('group', { name: 'Kanal' }).getByRole('button', { name: 'Ambil' }).click()
  await kasir.getByRole('button', { name: 'Tambah stamp' }).click()
  await expect(kasir.getByText('Beli 5, gratis 1.')).toBeVisible()
  await kasir.keyboard.press('Escape')

  // Struk memakai nama usaha baru.
  await kasir.getByRole('link', { name: 'Bayar', exact: true }).click()
  await kasir.getByRole('button', { name: 'Uang pas' }).click()
  await kasir.getByRole('button', { name: 'Selesai', exact: true }).click()
  await kasir.getByRole('link', { name: 'Cetak struk' }).click()
  // Pratinjau struk memakai isi yang sama dengan cetakan.
  await expect(kasir.getByText('BRAGA JUICE DAGO')).toBeVisible()

  // Login memakai nama baru.
  await kasir.evaluate(() => sessionStorage.clear())
  await kasir.goto('/')
  await expect(kasir.getByRole('heading', { level: 1 })).toHaveText('Braga Juice Dago')
})

test('halaman Data owner: cadangan versi 2 berisi akun dan katalog', async ({ page }) => {
  await masuk(page, { pin: PIN_OWNER })
  await page.goto('/owner/usaha')
  await page.getByLabel('Nama usaha').fill('Braga Juice Riau')
  await page.getByRole('button', { name: 'Simpan usaha' }).click()
  await expect(page.getByText('Usaha dan aturan disimpan.')).toBeVisible()

  await page.goto('/owner/data')
  await expect(page.getByRole('switch', { name: 'Cetak stiker setelah bayar' })).toBeVisible()
  const [unduh] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Unduh cadangan' }).click()])
  const isi = JSON.parse(await readFile((await unduh.path())!, 'utf8'))
  expect(isi.versi).toBe(2)
  expect(isi.data.akun.map((a: { nama: string }) => a.nama).sort()).toEqual(['Pemilik', 'Wulan'])
  expect(JSON.stringify(isi.data.akun)).not.toContain('"4321"')
  expect(isi.data.meta.find((m: { kunci: string }) => m.kunci === 'katalog').nilai.usaha.nama).toBe('Braga Juice Riau')

  // Info owner menautkan ke halaman Data.
  await page.goto('/kasir/info')
  await expect(page.getByRole('link', { name: /Data dan pengaturan/ })).toHaveAttribute('href', '/owner/data')
  await expect(page.getByRole('button', { name: 'Unduh cadangan' })).toHaveCount(0)
})

test('kembalikan menu bawaan', async ({ page }) => {
  await masuk(page, { pin: PIN_OWNER })
  await page.goto('/owner/usaha')
  await page.getByLabel('Nama usaha').fill('Usaha Lain')
  await page.getByRole('button', { name: 'Simpan usaha' }).click()
  await expect(page.getByText('Usaha dan aturan disimpan.')).toBeVisible()

  await page.goto('/owner/menu')
  await page.getByRole('button', { name: 'Menu bawaan' }).click()
  await expect(page.getByRole('button', { name: 'Ketik RESET dulu' })).toBeDisabled()
  await page.getByLabel('Ketik RESET untuk mengembalikan menu bawaan').fill('RESET')
  await page.getByRole('button', { name: 'Kembalikan sekarang' }).click()
  await expect(page.getByText('Menu dan aturan kembali ke bawaan.')).toBeVisible()
  await expect(page.getByRole('banner')).toContainText('Braga Juice')
  await expect(page.getByRole('banner')).not.toContainText('Usaha Lain')
})
