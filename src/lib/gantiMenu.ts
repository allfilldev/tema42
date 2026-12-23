/** Ganti menu setelah dibayar karena bahan habis (PRD 5.8, 6.3). Murni. */
import { daftarMenu } from '@/lib/katalog'
import type { BahanId } from '@/lib/tipe'
import { kanalById } from './harga'
import { lengkapiGelas } from './gelas'
import { habisMenu, lepasToppingHabis } from './bahan'
import type { Gelas, KanalId, LewatKembali, MetodeBayar } from './tipe'

export interface Pengganti {
  gelas: Gelas
  selisih: number
}

/** Gelas baru dari gelas lama dengan menu lain. Kustom tetap, topping yang habis dilepas, gratis dipertahankan. */
export function buatPengganti(lama: Gelas, slug: string, kanal: KanalId, habis: readonly BahanId[], idBaru: string): Gelas {
  const g = lengkapiGelas(
    { id: idBaru, menu: slug, besar: lama.besar, gula: lama.gula, es: lama.es, topping: lepasToppingHabis(lama.topping, habis), catatan: [...lama.catatan], gratis: lama.gratis },
    kanalById(kanal),
  )
  return { ...g, menggantikan: lama.id }
}

/**
 * Menu yang ditawarkan: bukan Tambahan, bukan Racik, bahannya ada, dan harga gelasnya
 * (ukuran, topping, kanal sama) tidak lebih mahal dari gelas lama. Urut dari yang termahal.
 */
export function daftarPengganti(lama: Gelas, kanal: KanalId, habis: readonly BahanId[]): Pengganti[] {
  return daftarMenu().filter((m) => m.kategori !== 'tambahan' && m.slug !== lama.menu && habisMenu(m, habis) === undefined)
    .map((m) => {
      const gelas = buatPengganti(lama, m.slug, kanal, habis, '')
      return { gelas, selisih: lama.dibayar - gelas.dibayar }
    })
    .filter((p) => p.gelas.harga <= lama.harga && p.selisih >= 0)
    .sort((a, b) => b.gelas.harga - a.gelas.harga || a.selisih - b.selisih)
}

/**
 * Cara selisih dikembalikan. Yang menentukan cara bayarnya, bukan kanal:
 * tunai, QRIS, dan campur dikembalikan tunai dari laci; lewat aplikasi tidak ada uang keluar.
 */
export function lewatPengembalianGanti(metode: MetodeBayar): LewatKembali | null {
  return metode === 'aplikasi' ? null : 'laci'
}
