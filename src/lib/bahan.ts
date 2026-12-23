/** Bahan habis: menu mati, dampak, topping (PRD 5.7, 2.5: stop, mati, dampak). */
import { daftarMenu, daftarTopping, namaPanjang, type Menu } from '@/lib/katalog'
import type { BahanId } from '@/lib/tipe'
import { bahanGelas } from './gelas'
import { cariKategori, cariMenu, namaBahan as namaBahanKatalog, racik } from '@/lib/katalog'
import type { GelasDraf } from './tipe'

/** Bahan gelas yang sedang habis. Kosong = gelas bisa dibuat. */
export function stop(g: Pick<GelasDraf, 'menu' | 'buah' | 'topping'>, habis: readonly BahanId[]): BahanId[] {
  return bahanGelas(g).filter((b) => habis.includes(b))
}

/** Bahan habis pertama dari sebuah menu, atau undefined. */
export const habisMenu = (m: Menu, habis: readonly BahanId[]) => m.bahan.find((b) => habis.includes(b))

/** Menu yang tidak bisa dipilih karena bahannya habis. */
export const mati = (habis: readonly BahanId[]): Menu[] => daftarMenu().filter((m) => habisMenu(m, habis) !== undefined)

/** Ringkasan sebelum disimpan: "5 menu tidak bisa dipilih" dan nama menunya. */
export function dampak(habis: readonly BahanId[]): { jumlah: number; judul: string; nama: string[] } {
  const ms = mati(habis)
  const top = daftarTopping().filter((t) => t.bahan && habis.includes(t.bahan))
  const nama = ms.map(namaPanjang).concat(top.map((t) => `topping ${t.nama}`))
  return {
    jumlah: ms.length,
    judul: ms.length ? `${ms.length} menu tidak bisa dipilih` : habis.length ? 'Semua menu masih bisa dipilih' : 'Semua bahan ada',
    nama: nama.length ? nama : habis.length ? [] : ['Ketuk bahan yang habis.'],
  }
}

/** Topping yang masih bisa dipilih. */
export const toppingTersedia = (habis: readonly BahanId[]) => daftarTopping().filter((t) => !t.bahan || !habis.includes(t.bahan))

/** Lepas topping yang bahannya habis. */
export const lepasToppingHabis = (topping: readonly string[], habis: readonly BahanId[]) => {
  const ada = new Set(toppingTersedia(habis).map((t) => t.id))
  return topping.filter((id) => ada.has(id))
}

/**
 * Menu gelas masih dijual: menu ada, aktif, dan kategorinya aktif. Racik: semua buahnya masih ditawarkan.
 * Gelas lama di keranjang bisa kehilangan menunya setelah owner mengubah katalog.
 */
export function menuTersedia(g: Pick<GelasDraf, 'menu' | 'buah'>): boolean {
  if (g.menu === 'racik') {
    const ada = new Set(racik().buah.map((b) => b.id))
    return (g.buah ?? []).every((b) => ada.has(b))
  }
  const m = cariMenu(g.menu)
  return !!m && m.aktif && cariKategori(m.kategori)?.aktif !== false
}

/** Masalah gelas yang menahan Bayar: bahan habis atau menu tidak dijual lagi. */
export function masalahGelas(g: Pick<GelasDraf, 'menu' | 'buah' | 'topping'>, habis: readonly BahanId[]): string | undefined {
  const b = stop(g, habis)[0]
  if (b) return `${namaBahanKatalog(b)} habis`
  if (!menuTersedia(g)) return 'Menu tidak dijual lagi'
  return undefined
}
