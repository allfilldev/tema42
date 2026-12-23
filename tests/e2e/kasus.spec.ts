/** Mangga habis, ganti menu setelah bayar, batalkan (PRD 14.7, 14.8). */
import { angkaLaporan, cetakan, expect, masuk, PIN_OWNER, tabel, test, ubin } from './bantu'
import type { Page } from '@playwright/test'

type Trx = { id: string; nomor: number; tanggal: string; status: string; antrian: string; total: number; pengembalian: { jenis: string; nominal: number; lewat: string }[] }

async function hariIni(page: Page, nomor: number) {
  const semua = await tabel<Trx & { dibayarPada: number }>(page, 'transaksi')
  const tgl = semua.reduce((a, t) => (t.tanggal > a ? t.tanggal : a), '')
  return semua.find((t) => t.tanggal === tgl && t.nomor === nomor)!
}

test('mangga habis: 5 menu mati, gelas di keranjang menahan Bayar, 021 dan 023 bisa diganti sesuai cara bayar', async ({ page }) => {
  await masuk(page)
  await ubin(page, 'Mangga').click()

  await page.getByRole('button', { name: 'Bahan habis' }).click()
  await page.getByRole('group', { name: 'Bahan' }).getByRole('button', { name: /^Mangga/ }).click()
  await expect(page.getByText(/5 menu tidak bisa dipilih/)).toBeVisible()
  await page.getByRole('button', { name: /^Simpan/ }).click()

  await expect(page.getByRole('button', { name: /, Mangga habis/ })).toHaveCount(5)
  await expect(page.getByText('Ganti gelas yang habis')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Bayar', exact: true })).toHaveCount(0)

  await page.goto('/kasir/antrian')
  await expect(page.getByText('Mangga habis. 021 dan 023 sudah dibayar dan memakai mangga.')).toBeVisible()

  // 023 dibayar tunai: selisih dikembalikan dari laci, stiker gelas baru dicetak.
  await page.getByRole('button', { name: 'Ganti menu' }).click()
  await expect(page.getByRole('dialog')).toContainText('Kembalikan tunai')
  await page.getByRole('button', { name: 'Ganti, cetak stiker' }).click()
  await expect.poll(async () => (await cetakan(page)).at(-1)).toMatchObject({ jenis: 'stiker', halaman: 1 })
  const t23 = await hariIni(page, 23)
  expect(t23.pengembalian).toEqual([expect.objectContaining({ jenis: 'ganti', lewat: 'laci' })])

  // 021 lewat aplikasi: tidak ada uang tunai keluar.
  await expect(page.getByText('Mangga habis. 021 masih memakai mangga.')).toBeVisible()
  await page.getByRole('button', { name: 'Ganti menu' }).click()
  await expect(page.getByRole('dialog')).toContainText('Tidak ada uang tunai keluar')
  await page.getByRole('button', { name: 'Ganti, cetak stiker' }).click()
  await expect(page.getByText(/Mangga habis\./)).toHaveCount(0)
  const t21 = await hariIni(page, 21)
  expect(t21.pengembalian.every((p) => p.lewat !== 'laci')).toBe(true)
})

test('batalkan mengeluarkan transaksi dari penjualan, antrian, dan stamp sekaligus', async ({ page }) => {
  // Owner, karena uji ini membaca Laporan.
  await masuk(page, { pin: PIN_OWNER })
  const t17 = await hariIni(page, 17)
  const saldoAwal = (await tabel<{ hp: string; saldo: number }>(page, 'stamp'))[0].saldo

  await page.goto('/kasir/laporan')
  const penjualanAwal = await angkaLaporan(page, 'Penjualan').textContent()

  await page.goto(`/kasir/riwayat?trx=${t17.id}`)
  await page.getByRole('button', { name: 'Batalkan', exact: true }).click()
  await page.getByRole('group', { name: 'Alasan' }).getByRole('button', { name: 'Pembeli batal' }).click()
  await page.getByRole('button', { name: /^Batalkan Rp/ }).click()
  await expect(page.getByText('017 dibatalkan.')).toBeVisible()

  expect((await hariIni(page, 17)).status).toBe('dibatalkan')
  expect((await tabel<{ saldo: number }>(page, 'stamp'))[0].saldo).toBe(saldoAwal - 2)

  await page.goto('/kasir/antrian')
  await expect(page.getByRole('article', { name: 'Pesanan 020' })).toBeVisible()
  await expect(page.getByRole('article', { name: 'Pesanan 017' })).toHaveCount(0)

  await page.goto('/kasir/laporan')
  const rp = (s: string | null) => Number((s ?? '').replace(/\D/g, ''))
  await expect.poll(async () => rp(await angkaLaporan(page, 'Penjualan').textContent())).toBe(rp(penjualanAwal) - t17.total)
})
