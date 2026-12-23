/** Bahan habis: menu mati, dampak, topping (PRD 5.7, 2.5: stop, mati, dampak). */
import { MENU, namaPanjang, TOPPING, type BahanId, type Menu } from '@/content/menu'
import { bahanGelas } from './gelas'
import type { GelasDraf } from './tipe'

/** Bahan gelas yang sedang habis. Kosong = gelas bisa dibuat. */
export function stop(g: Pick<GelasDraf, 'menu' | 'buah' | 'topping'>, habis: readonly BahanId[]): BahanId[] {
  return bahanGelas(g).filter((b) => habis.includes(b))
}

/** Bahan habis pertama dari sebuah menu, atau undefined. */
export const habisMenu = (m: Menu, habis: readonly BahanId[]) => m.bahan.find((b) => habis.includes(b))

/** Menu yang tidak bisa dipilih karena bahannya habis. */
export const mati = (habis: readonly BahanId[]): Menu[] => MENU.filter((m) => habisMenu(m, habis) !== undefined)

/** Ringkasan sebelum disimpan: "5 menu tidak bisa dipilih" dan nama menunya. */
export function dampak(habis: readonly BahanId[]): { jumlah: number; judul: string; nama: string[] } {
  const ms = mati(habis)
  const top = TOPPING.filter((t) => t.bahan && habis.includes(t.bahan))
  const nama = ms.map(namaPanjang).concat(top.map((t) => `topping ${t.nama}`))
  return {
    jumlah: ms.length,
    judul: ms.length ? `${ms.length} menu tidak bisa dipilih` : habis.length ? 'Semua menu masih bisa dipilih' : 'Semua bahan ada',
    nama: nama.length ? nama : habis.length ? [] : ['Ketuk bahan yang habis.'],
  }
}

/** Topping yang masih bisa dipilih. */
export const toppingTersedia = (habis: readonly BahanId[]) => TOPPING.filter((t) => !t.bahan || !habis.includes(t.bahan))

/** Lepas topping yang bahannya habis. */
export const lepasToppingHabis = (topping: readonly string[], habis: readonly BahanId[]) => {
  const ada = new Set(toppingTersedia(habis).map((t) => t.id))
  return topping.filter((id) => ada.has(id))
}
