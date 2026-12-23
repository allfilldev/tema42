/** Kas, Tutup shift, Laporan, dan CSV menghasilkan angka yang sama (PRD 14.9, S14, S15). */
import { readFile } from 'node:fs/promises'
import { angkaLaporan, cetakan, expect, masuk, PIN_OWNER, tabel, test } from './bantu'

const angka = (s: string | null) => Number((s ?? '').replace(/[^\d]/g, '')) * ((s ?? '').includes('−') ? -1 : 1)

test('kas keluar, tutup shift dengan selisih kurang 3.000, laporan dan CSV cocok', async ({ page }) => {
  // Owner: Laporan dan CSV khusus owner.
  await masuk(page, { pin: PIN_OWNER })

  // S14: kas keluar Buah dadakan 35.000.
  await page.getByRole('link', { name: 'Kas', exact: true }).click()
  await page.getByRole('button', { name: 'Buah dadakan' }).click()
  for (const k of ['3', '5', '000']) await page.getByRole('button', { name: k, exact: true }).click()
  await page.getByRole('button', { name: 'Simpan kas keluar Rp35.000' }).click()
  await expect(page.getByText('Kas keluar Buah dadakan Rp35.000 dicatat.')).toBeVisible()

  // Laporan hari ini vs CSV transaksi.
  await page.getByRole('link', { name: 'Laporan', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Laporan' })).toBeVisible()
  const penjualan = angka(await angkaLaporan(page, 'Penjualan').textContent())
  expect(penjualan).toBeGreaterThan(0)
  const [unduh] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Ekspor CSV' }).click()])
  expect(unduh.suggestedFilename()).toMatch(/^braga-juice-transaksi-\d{4}-\d{2}-\d{2}\.csv$/)
  const isi = await readFile((await unduh.path())!, 'utf8')
  expect(isi.charCodeAt(0)).toBe(0xfeff)
  const [kepala, ...baris] = isi.slice(1).trim().split('\r\n').map((b) => b.split(';'))
  const kolom = (n: string) => kepala.indexOf(n)
  const lunas = baris.filter((b) => b[kolom('status')] === 'lunas')
  expect(lunas.reduce((a, b) => a + Number(b[kolom('penjualan')]), 0)).toBe(penjualan)
  await expect(angkaLaporan(page, 'Transaksi')).toHaveText(String(lunas.length))

  // S15: tutup shift, laci dihitung 3.000 kurang dari seharusnya.
  await page.getByRole('link', { name: 'Info', exact: true }).click()
  await page.getByRole('link', { name: 'Tutup shift' }).click()
  const seharusnya = angka(await page.getByText('Seharusnya di laci').locator('..').locator('span').last().textContent())
  await page.getByRole('button', { name: 'Total langsung' }).click()
  for (const k of String(seharusnya - 3_000)) await page.getByRole('button', { name: k, exact: true }).click()
  await expect(page.getByText('Selisih kurang')).toBeVisible()
  await expect(page.getByText('Rp3.000', { exact: true })).toBeVisible()
  await page.getByLabel('Catatan selisih').fill('Receh kurang')
  await page.getByRole('button', { name: 'Tutup shift' }).click()

  await expect(page).toHaveURL(/\/$/)
  await expect(page.getByText('Masukkan PIN')).toBeVisible()
  await expect.poll(async () => (await cetakan(page)).at(-1)?.jenis).toBe('ringkasan')
  const shift = (await tabel<{ ditutupPada?: number; selisih?: number; seharusnya?: number; catatan?: string; dibukaPada: number }>(page, 'shift')).sort((a, b) => b.dibukaPada - a.dibukaPada)[0]
  expect(shift).toMatchObject({ seharusnya, selisih: -3_000, catatan: 'Receh kurang' })
  expect(shift.ditutupPada).toBeGreaterThan(0)

  // Setelah tutup: kasir masuk ke Buka shift, owner ke panel owner. Laporan menampilkan selisih kas.
  await masuk(page)
  await expect(page).toHaveURL(/buka-shift/)
  await page.evaluate(() => sessionStorage.clear())
  await masuk(page, { pin: PIN_OWNER })
  await expect(page).toHaveURL(/\/owner$/)
  await page.goto('/kasir/laporan')
  await expect(angkaLaporan(page, 'Selisih kas')).toHaveText('−Rp3.000')
  await expect(angkaLaporan(page, 'Penjualan')).toHaveText(`Rp${penjualan.toLocaleString('id-ID')}`)
})
