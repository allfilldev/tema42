/** Editor owner: menu, bahan, pilihan, foto, dan pembaruan langsung di tab kasir (Milestone 3). */
import type { Page } from '@playwright/test'
import { expect, masuk, PIN_OWNER, tabel, test, ubin } from './bantu'

// PNG 8 × 8 hijau kiwi: foto unggahan uji.
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAEUlEQVR4nGPo3W+DFTEMLQkAX0JiAT3uIQsAAAAASUVORK5CYII=', 'base64')

async function ketikHarga(page: Page, tombol: RegExp, angka: string) {
  await page.getByRole('button', { name: tombol }).click()
  const d = page.getByRole('dialog')
  for (let i = 0; i < 8; i++) await d.getByRole('button', { name: 'Hapus satu angka' }).click()
  for (const k of angka.match(/000|\d/g)!) await d.getByRole('button', { name: k, exact: true }).click()
  await d.getByRole('button', { name: /^Pakai/ }).click()
}

test('owner menambah bahan dan menu berfoto; tab kasir melihatnya tanpa muat ulang dan bisa menjualnya', async ({ page, context }) => {
  await masuk(page, { pin: PIN_OWNER })
  const kasir = await context.newPage()
  await masuk(kasir)
  await expect(kasir).toHaveURL(/\/kasir$/)
  await expect(ubin(kasir, 'Kiwi')).toHaveCount(0)

  // Bahan baru tanpa foto.
  await page.bringToFront()
  await page.goto('/owner/bahan')
  await page.getByRole('button', { name: 'Tambah bahan' }).click()
  await page.getByLabel('Nama bahan').fill('Kiwi')
  await page.getByRole('button', { name: 'Tambah bahan' }).last().click()
  await expect(page.getByText('Bahan Kiwi disimpan.')).toBeVisible()

  // Menu baru dengan foto unggahan.
  await page.goto('/owner/menu')
  await page.getByRole('button', { name: 'Tambah menu' }).first().click()
  const form = page.getByRole('complementary', { name: 'Detail menu' })
  await expect(form.getByRole('button', { name: 'Isi nama dulu' })).toBeDisabled()
  await form.getByLabel('Nama menu').fill('Kiwi')
  await ketikHarga(page, /Harga Reguler$/, '16000')
  await form.getByRole('group', { name: 'Bahan menu' }).getByRole('button', { name: 'Kiwi' }).click()
  await form.getByLabel('Pilih foto').setInputFiles({ name: 'kiwi.png', mimeType: 'image/png', buffer: PNG })
  await expect(form.getByRole('button', { name: 'Ganti foto' })).toBeVisible()
  await form.getByRole('button', { name: 'Tambah menu' }).click()
  await expect(page.getByText('Menu Kiwi disimpan.')).toBeVisible()

  const foto = await tabel<{ id: string; tipe: string }>(page, 'foto')
  expect(foto).toHaveLength(1)
  expect(foto[0].tipe).toMatch(/^image\/(webp|jpeg)$/)

  // Tab kasir: ubin baru muncul dengan foto unggahan, tanpa muat ulang.
  await kasir.bringToFront()
  await expect(ubin(kasir, 'Kiwi')).toBeVisible()
  await expect(ubin(kasir, 'Kiwi')).toHaveAccessibleName(/^Kiwi\s*,\s*16\.000/)
  await expect(ubin(kasir, 'Kiwi').locator('img')).toHaveAttribute('src', /^blob:/)
  await ubin(kasir, 'Kiwi').click()
  await expect(kasir.getByText('Jus Kiwi').first()).toBeVisible()
  await kasir.getByRole('link', { name: 'Bayar', exact: true }).click()
  await kasir.getByRole('button', { name: 'Uang pas' }).click()
  await kasir.getByRole('button', { name: 'Selesai', exact: true }).click()
  await expect(kasir).toHaveURL(/selesai/)
  const id = new URL(kasir.url()).searchParams.get('trx')
  const t = (await tabel<{ id: string; total: number; gelas: { menu: string; nama: string }[] }>(kasir, 'transaksi')).find((x) => x.id === id)
  expect(t).toMatchObject({ total: 16_000, gelas: [{ menu: 'jus-kiwi', nama: 'Jus Kiwi' }] })

  // Setelah terjual, menu Kiwi tidak bisa dihapus, hanya dinonaktifkan.
  await page.bringToFront()
  await page.goto('/owner/menu?menu=jus-kiwi')
  await expect(page.getByRole('complementary', { name: 'Detail menu' }).getByRole('button', { name: /^Hapus/ })).toHaveCount(0)
})

test('ubah harga dan nonaktifkan menu: kasir ikut berubah, transaksi lama tetap', async ({ page, context }) => {
  await masuk(page, { pin: PIN_OWNER })
  const kasir = await context.newPage()
  await masuk(kasir)
  await ubin(kasir, 'Jeruk').click()
  await expect(kasir.getByRole('link', { name: 'Bayar', exact: true })).toBeVisible()

  await page.bringToFront()
  await page.goto('/owner/menu?menu=jus-mangga')
  const form = page.getByRole('complementary', { name: 'Detail menu' })
  await ketikHarga(page, /Harga Reguler$/, '15000')
  await form.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByText('Menu Mangga disimpan.')).toBeVisible()

  await page.goto('/owner/menu?menu=jus-jeruk')
  await page.getByRole('switch', { name: 'Menu dijual' }).click()
  await page.getByRole('complementary', { name: 'Detail menu' }).getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByText('Menu Jeruk disimpan.')).toBeVisible()

  await kasir.bringToFront()
  await expect(ubin(kasir, 'Mangga')).toHaveAccessibleName(/^Mangga\s*,\s*15\.000/)
  await expect(ubin(kasir, 'Jeruk')).toHaveCount(0)
  await expect(kasir.getByText('Menu tidak dijual lagi, ganti menu')).toBeVisible()
  await expect(kasir.getByText('Ganti gelas yang habis')).toBeVisible()

  // Transaksi demo lama dengan Jus Mangga tetap 14.000.
  const lama = (await tabel<{ kanal: string; gelas: { menu: string; harga: number; besar: boolean; topping: string[] }[] }>(kasir, 'transaksi'))
    .filter((x) => x.kanal === 'ambil')
    .flatMap((x) => x.gelas)
    .filter((g) => g.menu === 'jus-mangga' && !g.besar && !g.topping.length)
  expect(lama.length).toBeGreaterThan(0)
  expect(new Set(lama.map((g) => g.harga))).toEqual(new Set([14_000]))

  // Menu yang pernah dijual tidak bisa dihapus.
  await page.bringToFront()
  await page.goto('/owner/menu?menu=jus-mangga')
  await expect(page.getByRole('complementary', { name: 'Detail menu' }).getByRole('button', { name: /^Hapus/ })).toHaveCount(0)
})

test('pilihan: harga Besar dan topping baru dipakai kasir', async ({ page, context }) => {
  await masuk(page, { pin: PIN_OWNER })
  await page.goto('/owner/pilihan')
  await ketikHarga(page, /Tambahan harga ukuran Besar$/, '6000')
  await page.getByRole('button', { name: 'Tambah topping' }).click()
  await page.getByLabel('Nama topping 6').fill('Keju')
  await ketikHarga(page, /Harga topping Keju$/, '4000')
  await page.getByRole('button', { name: 'Simpan pilihan' }).click()
  await expect(page.getByText('Pilihan gelas disimpan.')).toBeVisible()

  const kasir = await context.newPage()
  await masuk(kasir)
  await ubin(kasir, 'Alpukat').click()
  await expect(kasir.getByRole('group', { name: 'Ukuran' }).getByRole('button', { name: /Besar\s*\+6\.000/ })).toBeVisible()
  await kasir.getByRole('group', { name: 'Topping' }).getByRole('button', { name: /^Keju/ }).click()
  await kasir.getByRole('group', { name: 'Ukuran' }).getByRole('button', { name: /^Besar/ }).click()
  // 15.000 + 6.000 + 4.000
  await expect(kasir.getByText('Rp25.000').first()).toBeVisible()
})
