/** Alur utama: S3, ketukan ganda Selesai, muat ulang keranjang, cetak stiker (PRD 14.2, 14.4, 14.5, 14.12). */
import { cetakan, expect, isiPesananS3, masuk, tabel, test, ubin } from './bantu'

test('S3: lima gelas, total Rp88.000, tunai 100.000, kembalian Rp12.000, stiker 5 halaman 40 × 30 mm', async ({ page }) => {
  await masuk(page)
  await isiPesananS3(page)
  await page.getByLabel('Nama pembeli').fill('Dinda')
  await expect(page.getByText('Rp88.000').first()).toBeVisible()
  await page.getByRole('link', { name: 'Bayar', exact: true }).click()
  await expect(page).toHaveURL(/\/kasir\/bayar/)
  await page.getByRole('button', { name: '100.000', exact: true }).click()
  await page.getByRole('button', { name: 'Selesai', exact: true }).click()

  await expect(page).toHaveURL(/\/kasir\/selesai\?trx=/)
  await expect(page.getByText('Rp12.000')).toBeVisible()
  await expect(page.getByRole('heading', { name: '5 stiker gelas' })).toBeVisible()

  // "Cetak stiker setelah bayar" menyala: dialog cetak langsung terbuka, satu halaman per gelas.
  await expect.poll(() => cetakan(page)).toEqual([{ jenis: 'stiker', halaman: 5, page: '@page { size: 40mm 30mm; margin: 0 }' }])

  const trx = (await tabel<{ id: string; nomor: number; total: number; bayar: { kembalian: number } }>(page, 'transaksi')).find((t) => page.url().includes(t.id))
  expect(trx).toMatchObject({ nomor: 25, total: 88_000, bayar: { kembalian: 12_000 } })
})

test('stiker di pratinjau cetak: satu halaman per gelas, 40 × 30 mm, tanpa luapan', async ({ page }) => {
  await masuk(page)
  await isiPesananS3(page)
  await page.getByRole('link', { name: 'Bayar', exact: true }).click()
  await page.getByRole('button', { name: 'Uang pas' }).click()
  await page.getByRole('button', { name: 'Selesai', exact: true }).click()
  await expect(page).toHaveURL(/selesai/)
  await expect.poll(async () => (await cetakan(page)).length).toBe(1)

  // Tahan area cetak supaya bisa diukur dan dibuat PDF.
  await page.evaluate(() => ((window as unknown as { __tahanCetak: boolean }).__tahanCetak = true))
  await page.getByRole('button', { name: 'Cetak 5 stiker' }).click()
  await expect.poll(async () => (await cetakan(page)).length).toBe(2)
  await page.emulateMedia({ media: 'print' })
  const ukur = await page.locator('#area-cetak > div').evaluateAll((els) => els.map((e) => ({ w: e.clientWidth, h: e.clientHeight, luap: e.scrollHeight > e.clientHeight })))
  expect(ukur).toHaveLength(5)
  for (const u of ukur) expect(u).toEqual({ w: 151, h: 113, luap: false })

  const pdf = await page.pdf({ preferCSSPageSize: true })
  const halaman = pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) ?? []
  expect(halaman).toHaveLength(5)
})

test('ketukan ganda di Selesai hanya membuat satu transaksi dan satu nomor', async ({ page }) => {
  await masuk(page)
  await ubin(page, 'Jeruk').click()
  await page.getByRole('link', { name: 'Bayar', exact: true }).click()
  await page.getByRole('button', { name: 'Uang pas' }).click()
  await page.getByRole('button', { name: 'Selesai', exact: true }).dblclick()
  await expect(page).toHaveURL(/selesai/)
  const semua = await tabel<{ id: string; nomor: number; tanggal: string }>(page, 'transaksi')
  const baru = semua.find((t) => page.url().includes(t.id))!
  const hariIni = semua.filter((t) => t.tanggal === baru.tanggal && t.nomor >= 25)
  expect(hariIni.map((t) => t.nomor)).toEqual([25])
})

test('muat ulang di tengah pesanan tidak menghilangkan keranjang', async ({ page }) => {
  await masuk(page)
  await ubin(page, 'Mangga').click()
  await ubin(page, 'Alpukat').click()
  await page.getByLabel('Nama pembeli').fill('Rara')
  await page.waitForTimeout(600) // draft disimpan 250 ms setelah berubah
  await page.reload()
  // Tab yang dimuat ulang tetap tidak terkunci (sessionStorage).
  await expect(page).toHaveURL(/\/kasir$/)
  await expect(ubin(page, 'Mangga')).toHaveAccessibleName(/1 di keranjang/)
  await expect(ubin(page, 'Alpukat')).toHaveAccessibleName(/1 di keranjang/)
  await expect(page.getByLabel('Nama pembeli')).toHaveValue('Rara')
})
