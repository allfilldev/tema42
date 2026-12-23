import { test as dasar, expect, type Page } from '@playwright/test'

/**
 * Fixture bersama:
 * - uji gagal bila ada error di console atau error halaman (PRD 14.1),
 * - window.print diganti: isi area cetak dicatat di window.__cetak, lalu afterprint dikirim.
 */
export const test = dasar.extend<{ galat: string[] }>({
  galat: [
    async ({ page }, pakai) => {
      const galat: string[] = []
      page.on('console', (m) => {
        if (m.type() === 'error') galat.push(m.text())
      })
      page.on('pageerror', (e) => galat.push(e.message))
      await page.addInitScript(() => {
        const w = window as unknown as { __cetak: unknown[]; __tahanCetak?: boolean }
        w.__cetak = []
        window.print = () => {
          const a = document.getElementById('area-cetak')
          w.__cetak.push({
            jenis: a?.dataset.jenis,
            halaman: a?.children.length ?? 0,
            page: [...document.querySelectorAll('style[data-cetak]')].map((s) => s.textContent).join(''),
          })
          if (!w.__tahanCetak) setTimeout(() => window.dispatchEvent(new Event('afterprint')), 30)
        }
      })
      await pakai(galat)
      expect(galat, 'error di console').toEqual([])
    },
    { auto: true },
  ],
})
export { expect }

export type Cetak = { jenis?: string; halaman: number; page: string }
export const cetakan = (page: Page) => page.evaluate(() => (window as unknown as { __cetak: Cetak[] }).__cetak)

export const PIN_KASIR = '1234'
export const PIN_OWNER = '4321'

/**
 * Masuk dengan PIN (kasir 1234, owner 4321). Tab baru selalu terkunci (PRD 4.4).
 * `demo` memuat data contoh saat pertama dibuka.
 */
export async function masuk(page: Page, o: { demo?: boolean; pin?: string } = {}) {
  const demo = o.demo ?? true
  await page.goto('/')
  const contoh = page.getByRole('button', { name: /data contoh/ })
  const kosong = page.getByRole('button', { name: 'Mulai kosong' })
  await expect(page.getByText('Masukkan PIN')).toBeVisible()
  if (demo && (await contoh.isVisible())) await contoh.click()
  else if (!demo && (await kosong.isVisible())) await kosong.click()
  for (const d of o.pin ?? PIN_KASIR) await page.getByRole('button', { name: d, exact: true }).click()
  await page.getByRole('button', { name: /^Masuk sebagai/ }).click()
  await expect(page).toHaveURL(/\/(kasir|owner)/)
}

/** Ubin menu berdasarkan nama di ubin, misalnya "Mangga" (kategori Jus Buah). */
export const ubin = (page: Page, nama: string) => page.getByRole('button', { name: new RegExp(`^${nama}\\s*,`) })

/** Pilih opsi kustom dalam grup (Ukuran, Gula, Es, Topping, Catatan). */
export const opsi = (page: Page, grup: string, nama: string) => page.getByRole('group', { name: grup, exact: true }).getByRole('button', { name: new RegExp(`^${nama}`) })

/** Baca isi satu tabel IndexedDB. */
export function tabel<T = Record<string, unknown>>(page: Page, nama: string): Promise<T[]> {
  return page.evaluate(
    (n) =>
      new Promise<T[]>((ok, gagal) => {
        const q = indexedDB.open('braga-juice')
        q.onerror = () => gagal(q.error)
        q.onsuccess = () => {
          const r = q.result.transaction(n).objectStore(n).getAll()
          r.onsuccess = () => {
            q.result.close()
            ok(r.result as T[])
          }
        }
      }),
    nama,
  )
}

/** Pesanan S3 (PRD 14.2): 5 gelas, Rp88.000. */
export async function isiPesananS3(page: Page) {
  await ubin(page, 'Mangga').click()
  await opsi(page, 'Ukuran', 'Besar').click()
  await opsi(page, 'Gula', 'Gula sedikit').click()
  await ubin(page, 'Alpukat').click()
  await opsi(page, 'Es', 'Tanpa es').click()
  await ubin(page, 'Stroberi Pisang').click()
  await opsi(page, 'Topping', 'Chia').click()
  await ubin(page, 'Jambu').click()
  await opsi(page, 'Gula', 'Tanpa gula').click()
  await opsi(page, 'Es', 'Es sedikit').click()
  await ubin(page, 'Wortel Jeruk').click()
  await opsi(page, 'Ukuran', 'Besar').click()
}

/** Angka di bawah label Laporan ("Penjualan", "Transaksi", "Selisih kas"). */
export const angkaLaporan = (page: Page, label: string) => page.getByText(label, { exact: true }).locator('xpath=following-sibling::div[1]')
