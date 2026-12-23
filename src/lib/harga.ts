/** Harga gelas per kanal (PRD 6.1). Murni: tanpa React dan Dexie. */
import { menuBySlug, RACIK, TOPPING, UKURAN, type BahanId } from '@/content/menu'
import { daftarKanal, usaha, type Kanal, type KanalId } from '@/content/usaha'

/** Bagian gelas yang menentukan harga. */
export interface DasarHarga {
  menu: string
  buah?: readonly BahanId[]
  besar: boolean
  topping: readonly string[]
  gratis?: boolean
}

export const kanalById = (id: KanalId): Kanal => daftarKanal.find((k) => k.id === id) ?? daftarKanal[0]

export const adalahTambahan = (g: Pick<DasarHarga, 'menu'>) => g.menu !== 'racik' && menuBySlug.get(g.menu)?.kategori === 'tambahan'

export function hargaBuah(id: BahanId): number {
  const b = RACIK.buah.find((x) => x.id === id)
  if (!b) throw new Error(`Buah racik tidak dikenal: ${id}`)
  return b.harga
}

/** Harga menu sebelum ukuran dan topping. Untuk racik: dasar + harga buah. */
export function dasarMenu(g: DasarHarga): number {
  if (g.menu === 'racik') return RACIK.dasar + (g.buah ?? []).reduce((a, f) => a + hargaBuah(f), 0)
  const m = menuBySlug.get(g.menu)
  if (!m) throw new Error(`Menu tidak dikenal: ${g.menu}`)
  return m.harga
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
  const top = g.topping.reduce((a, id) => a + (TOPPING.find((t) => t.id === id)?.harga ?? 0), 0)
  return (g.besar ? UKURAN.besar : 0) + top
}

export const sebelum = (g: DasarHarga, kanal: Kanal = kanalById('ambil')) => dasar(g, kanal) + ekstra(g)

/** Naikkan persen kanal lalu bulatkan ke atas per gelas. */
export function naik(n: number, persen: number, bulat: number = usaha.bulatkan): number {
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
