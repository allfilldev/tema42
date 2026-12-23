/** Harga gelas per kanal (PRD 6.1). Murni terhadap katalog aktif: tanpa React dan Dexie. */
import { cariKanal, cariMenu, cariTopping, katalog, KATEGORI_TAMBAHAN, ukuranBesar, usaha, type Kanal } from '@/lib/katalog'
import type { BahanId, KanalId } from '@/lib/tipe'

/** Bagian gelas yang menentukan harga. */
export interface DasarHarga {
  menu: string
  buah?: readonly BahanId[]
  besar: boolean
  topping: readonly string[]
  gratis?: boolean
}

export const kanalById = (id: KanalId): Kanal => cariKanal(id)

export const adalahTambahan = (g: Pick<DasarHarga, 'menu'>) => g.menu !== 'racik' && cariMenu(g.menu)?.kategori === KATEGORI_TAMBAHAN

export function hargaBuah(id: BahanId): number {
  // Semua buah racik di katalog, termasuk yang bahannya sedang nonaktif (gelas lama tetap terhitung).
  const b = katalog().racik.buah.find((x) => x.id === id)
  // Buah yang sudah dihapus dari katalog: 0, gelasnya ditahan oleh masalahGelas (lib/bahan).
  return b?.harga ?? 0
}

/** Harga menu sebelum ukuran dan topping. Untuk racik: dasar + harga buah. */
export function dasarMenu(g: DasarHarga): number {
  if (g.menu === 'racik') return katalog().racik.dasar + (g.buah ?? []).reduce((a, f) => a + hargaBuah(f), 0)
  const m = cariMenu(g.menu)
  return m?.harga ?? 0
}

function hargaKhusus(g: DasarHarga, kanal: Kanal): number | undefined {
  return g.menu === 'racik' ? undefined : kanal.hargaKhusus?.[g.menu]
}

/** dasar(g) = harga khusus kanal bila ada, selain itu harga menu atau racik. */
export function dasar(g: DasarHarga, kanal: Kanal = kanalById('ambil')): number {
  return hargaKhusus(g, kanal) ?? dasarMenu(g)
}

/** Ukuran + topping. Tambahan tidak punya kustom. */
export function ekstra(g: DasarHarga): number {
  if (adalahTambahan(g)) return 0
  const top = g.topping.reduce((a, id) => a + (cariTopping(id)?.harga ?? 0), 0)
  return (g.besar ? ukuranBesar() : 0) + top
}

export const sebelum = (g: DasarHarga, kanal: Kanal = kanalById('ambil')) => dasar(g, kanal) + ekstra(g)

/** Naikkan persen kanal lalu bulatkan ke atas per gelas. */
export function naik(n: number, persen: number, bulat: number = usaha().bulatkan): number {
  if (persen === 0) return n
  return Math.ceil((n * (100 + persen)) / (100 * bulat)) * bulat
}

/**
 * harga(g): persen kanal berlaku per gelas. Bila menu punya harga khusus kanal,
 * persen hanya dikenakan pada ukuran dan topping.
 */
export function harga(g: DasarHarga, kanal: Kanal = kanalById('ambil')): number {
  if (kanal.persen === 0) return sebelum(g, kanal)
  const khusus = hargaKhusus(g, kanal)
  if (khusus !== undefined) return khusus + naik(ekstra(g), kanal.persen)
  return naik(sebelum(g, kanal), kanal.persen)
}

/** Gratis stamp memotong harga menu Reguler. Hanya kanal Ambil. */
export const potongan = (g: DasarHarga, kanal: Kanal = kanalById('ambil')) =>
  g.gratis && kanal.persen === 0 && kanal.id === 'ambil' ? dasar(g, kanal) : 0

export const dibayar = (g: DasarHarga, kanal: Kanal = kanalById('ambil')) => harga(g, kanal) - potongan(g, kanal)

export const total = (gs: readonly DasarHarga[], kanal: Kanal = kanalById('ambil')) => gs.reduce((a, g) => a + dibayar(g, kanal), 0)
