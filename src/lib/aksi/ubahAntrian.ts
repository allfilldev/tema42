import { db } from '../db'
import type { StatusAntrian, Transaksi } from '../tipe'
import { AksiGagal, sekarang } from './umum'

async function ubah(id: string, f: (t: Transaksi) => Partial<Transaksi>) {
  const d = db()
  return d.transaction('rw', d.transaksi, async () => {
    const t = await d.transaksi.get(id)
    if (!t) throw new AksiGagal('Pesanan tidak ditemukan.')
    if (t.status === 'dibatalkan') throw new AksiGagal('Pesanan ini sudah dibatalkan.')
    const ubahan = f(t)
    await d.transaksi.update(id, ubahan)
    return { ...t, ...ubahan } as Transaksi
  })
}

/** Menunggu, Diracik, Siap, lalu Diambil (PRD 5.11). */
export const mulaiRacik = (id: string) => ubah(id, () => ({ antrian: 'diracik' as StatusAntrian, diracikPada: sekarang() }))

/** Panggil: status Siap dan catat waktu panggil. Bisa diulang untuk "Panggil lagi". */
export const panggil = (id: string) =>
  ubah(id, (t) => ({ antrian: 'siap' as StatusAntrian, dipanggilPada: sekarang(), ...(t.diracikPada ? {} : { diracikPada: sekarang() }) }))

export const sudahDiambil = (id: string) => ubah(id, () => ({ antrian: 'diambil' as StatusAntrian, diambilPada: sekarang() }))

/** Tandai satu gelas selesai diracik. Opsional, tidak menghalangi Panggil. */
export const tandaiGelas = (id: string, gelasId: string, selesai: boolean) =>
  ubah(id, (t) => ({ gelas: t.gelas.map((g) => (g.id === gelasId ? { ...g, selesai } : g)) }))
