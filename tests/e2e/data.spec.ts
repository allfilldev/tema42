/** Cadangan, reset, pulihkan, penyimpanan penuh dan diblokir (PRD 14.10, 14.11). */
import type { Page } from '@playwright/test'
import { expect, masuk, PIN_OWNER, tabel, test, ubin } from './bantu'

const jumlah = async (page: Page) => ({
  transaksi: (await tabel(page, 'transaksi')).length,
  kas: (await tabel(page, 'kas')).length,
  stamp: (await tabel(page, 'stamp')).length,
})

test('unduh cadangan, reset, lalu pulihkan mengembalikan jumlah transaksi, kas, dan kartu stamp yang sama', async ({ page }) => {
  await masuk(page, { pin: PIN_OWNER })
  // Satu catatan kas tambahan supaya isinya berbeda dari data demo baru.
  await page.goto('/kasir/kas')
  await page.getByRole('button', { name: 'Galon' }).click()
  for (const k of ['2', '2', '000']) await page.getByRole('button', { name: k, exact: true }).click()
  await page.getByRole('button', { name: /^Simpan kas keluar/ }).click()
  await expect(page.getByText(/dicatat\.$/)).toBeVisible()
  const sebelum = await jumlah(page)

  await page.goto('/owner/data')
  const [unduh] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Unduh cadangan' }).click()])
  expect(unduh.suggestedFilename()).toMatch(/^braga-juice-cadangan-\d{4}-\d{2}-\d{2}\.json$/)
  const file = (await unduh.path())!
  await expect(page.getByText('Terakhir dicadangkan hari ini.')).toBeVisible()

  await page.getByRole('button', { name: 'Reset data demo' }).click()
  await expect(page.getByRole('button', { name: 'Ketik RESET dulu' })).toBeDisabled()
  await page.getByLabel('Ketik RESET untuk melanjutkan').fill('RESET')
  await page.getByRole('button', { name: 'Reset sekarang' }).click()
  await expect(page.getByText('Data demo dimuat ulang.')).toBeVisible()
  expect((await jumlah(page)).kas).toBe(sebelum.kas - 1)

  await page.locator('input[type=file]').setInputFiles(file)
  await expect(page.getByRole('dialog')).toContainText(`${sebelum.transaksi} transaksi`)
  await page.getByRole('button', { name: 'Ganti semua data di perangkat ini' }).click()
  await expect(page.getByText(/^Data dipulihkan/)).toBeVisible()
  expect(await jumlah(page)).toEqual(sebelum)
})

test('file cadangan lain ditolak dengan pesan jelas', async ({ page }) => {
  await masuk(page, { pin: PIN_OWNER })
  await page.goto('/owner/data')
  await page.locator('input[type=file]').setInputFiles({ name: 'lain.json', mimeType: 'application/json', buffer: Buffer.from('{"aplikasi":"lain","versi":1}') })
  await expect(page.getByText(/bukan cadangan Braga Juice/)).toBeVisible()
})

test('simulasi penyimpanan penuh tidak menghilangkan transaksi terakhir', async ({ page }) => {
  await masuk(page)
  await page.evaluate(() => sessionStorage.setItem('braga-simulasi-penuh', '1'))
  await ubin(page, 'Jeruk').click()
  await page.getByRole('link', { name: 'Bayar', exact: true }).click()
  await page.getByRole('button', { name: 'Uang pas' }).click()
  await page.getByRole('button', { name: 'Selesai', exact: true }).click()

  const layar = page.getByRole('alertdialog')
  await expect(layar).toContainText('Penyimpanan browser penuh.')
  await expect(layar).toContainText('Transaksi 025 belum tersimpan.')
  await expect(page.getByRole('button', { name: 'Hapus data lebih dari 90 hari' })).toBeDisabled()
  await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Unduh cadangan dulu' }).click()])
  await page.getByRole('button', { name: 'Hapus data lebih dari 90 hari' }).click()

  await expect(page).toHaveURL(/selesai\?trx=/)
  const id = new URL(page.url()).searchParams.get('trx')
  expect((await tabel<{ id: string; nomor: number }>(page, 'transaksi')).find((t) => t.id === id)).toMatchObject({ nomor: 25 })
})

test('penyimpanan diblokir: layar diblokir, lalu pakai tanpa simpan dengan pita tetap', async ({ page }) => {
  // Seperti mode penyamaran yang memblokir penyimpanan: membuka database gagal.
  await page.addInitScript(() => {
    IDBFactory.prototype.open = function () {
      throw new DOMException('Penyimpanan diblokir', 'InvalidStateError')
    }
  })
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Browser ini tidak mengizinkan penyimpanan.' })).toBeVisible()
  await page.getByRole('button', { name: 'Pakai tanpa simpan' }).click()
  await expect(page.getByText('Mode tanpa simpan. Data hilang saat tab ditutup.')).toBeVisible()
  await page.getByRole('button', { name: /data contoh/ }).click()
  for (const d of '1234') await page.getByRole('button', { name: d, exact: true }).click()
  await page.getByRole('button', { name: /^Masuk sebagai/ }).click()
  await expect(page).toHaveURL(/\/kasir$/)
  await expect(page.getByText('Mode tanpa simpan. Data hilang saat tab ditutup.')).toBeVisible()
})
