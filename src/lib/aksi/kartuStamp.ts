import { db } from '../db'
import { hpValid } from '../stamp'
import type { KartuStamp } from '../tipe'
import { AksiGagal } from './umum'

export async function cariKartu(hp: string): Promise<KartuStamp | undefined> {
  if (!hpValid(hp)) return undefined
  return db().stamp.get(hp)
}

/**
 * Hapus kartu stamp (PRD 5.18). Nomor HP dan nama kartu di transaksi lama ikut dikosongkan,
 * jumlah stamp masuk dan pakai tetap tercatat.
 */
export async function hapusKartu(hp: string): Promise<void> {
  const d = db()
  await d.transaction('rw', [d.stamp, d.transaksi], async () => {
    if (!(await d.stamp.get(hp))) throw new AksiGagal('Kartu tidak ditemukan.')
    await d.stamp.delete(hp)
    await d.transaksi
      .filter((t) => t.stamp?.hp === hp)
      .modify((t) => {
        if (t.stamp) t.stamp = { ...t.stamp, hp: '', nama: '' }
      })
  })
}
