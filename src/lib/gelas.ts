/** Nama, ringkasan kustom, dan bahan gelas (PRD 2.5: nama, kus, bahan). */
import { CATATAN, menuBySlug, namaBahan, namaPanjang, TOPPING, type BahanId } from '@/content/menu'
import type { Kanal } from '@/content/usaha'
import { adalahTambahan, dasar, dibayar, harga, kanalById } from './harga'
import type { Gelas, GelasDraf } from './tipe'

/** Gelas baru dengan pilihan bawaan. */
export function gelasBaru(id: string, menu: string, buah?: BahanId[]): GelasDraf {
  return { id, menu, ...(menu === 'racik' ? { buah: [...(buah ?? [])] } : {}), besar: false, gula: 'normal', es: 'normal', topping: [], catatan: [], gratis: false }
}

/** "Jus Mangga", "Stroberi Pisang", "Racik Mangga + Stroberi". Tanpa ukuran. */
export function namaGelas(g: Pick<GelasDraf, 'menu' | 'buah'>): string {
  if (g.menu === 'racik') return 'Racik ' + (g.buah ?? []).map((b) => namaBahan[b]).join(' + ')
  const m = menuBySlug.get(g.menu)
  return m ? namaPanjang(m) : g.menu
}

/** Judul baris: nama + " Besar" bila ukuran besar. */
export function judulGelas(g: Pick<GelasDraf, 'menu' | 'buah' | 'besar'> & { nama?: string }): string {
  const n = g.nama ?? namaGelas(g)
  return n + (g.besar && !adalahTambahan(g) ? ' Besar' : '')
}

/**
 * Ringkasan yang beda dari biasanya: "gula sedikit, tanpa es, + chia, es dipisah".
 * Gula dan es normal tidak ditulis (Storyboard 1).
 */
export function ringkasKustom(g: Pick<GelasDraf, 'menu' | 'gula' | 'es' | 'topping' | 'catatan'>): string {
  if (adalahTambahan(g)) return ''
  const gula = { normal: '', sedikit: 'gula sedikit', tanpa: 'tanpa gula' }[g.gula]
  const es = { normal: '', sedikit: 'es sedikit', tanpa: 'tanpa es' }[g.es]
  const top = g.topping.map((id) => '+ ' + (TOPPING.find((t) => t.id === id)?.nama ?? id).toLowerCase())
  const cat = g.catatan.map((id) => (CATATAN.find((c) => c.id === id)?.nama ?? id).toLowerCase())
  return [gula, es, ...top, ...cat].filter(Boolean).join(', ')
}

/** Bahan yang dipakai gelas, termasuk topping yang punya bahan (Yogurt). */
export function bahanGelas(g: Pick<GelasDraf, 'menu' | 'buah' | 'topping'>): BahanId[] {
  const dasarBahan: BahanId[] = g.menu === 'racik' ? [...(g.buah ?? [])] : [...(menuBySlug.get(g.menu)?.bahan ?? [])]
  for (const id of g.topping) {
    const b = TOPPING.find((t) => t.id === id)?.bahan
    if (b && !dasarBahan.includes(b)) dasarBahan.push(b)
  }
  return dasarBahan
}

/** Salinan lengkap untuk disimpan di transaksi: nama, bahan, dan harga per kanal. */
export function lengkapiGelas(d: GelasDraf, kanal: Kanal = kanalById('ambil'), lama?: Partial<Gelas>): Gelas {
  const tambahan = adalahTambahan(d)
  return {
    ...d,
    // Tambahan tidak punya kustom.
    ...(tambahan ? { besar: false, gula: 'normal' as const, es: 'normal' as const, topping: [], catatan: [] } : {}),
    nama: namaGelas(d),
    bahan: bahanGelas(d),
    tambahan,
    dasar: dasar(d, kanal),
    harga: harga(d, kanal),
    dibayar: dibayar(d, kanal),
    selesai: lama?.selesai ?? false,
  }
}
