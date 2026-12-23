import { db } from '../db'
import { uid } from '../id'
import { urutanShift } from '../shift'
import { tanggalJakarta } from '../waktu'
import type { BahanId, Shift } from '../tipe'
import { AksiGagal, sekarang, shiftTerbukaDi } from './umum'

/**
 * Buka shift (PRD 5.2). Tanggal usaha = tanggal saat dibuka. Hanya satu shift terbuka:
 * dua tab yang membuka bersamaan diserialkan oleh transaksi rw dan yang kedua ditolak.
 * `bahanAda` = bahan yang ditandai "Sudah ada lagi" di layar Buka shift.
 */
export async function bukaShift(o: { kasir: string; akunId?: string; modalAwal: number; bahanAda?: BahanId[] }): Promise<{ shift: Shift; pertama: boolean }> {
  if (!Number.isInteger(o.modalAwal) || o.modalAwal < 0) throw new AksiGagal('Modal awal tidak valid.')
  const d = db()
  const hasil = await d.transaction('rw', d.shift, d.bahanHabis, async () => {
    if (await shiftTerbukaDi(d)) throw new AksiGagal('Sudah ada shift yang terbuka.')
    const semua = await d.shift.toArray()
    const t = sekarang()
    const tanggal = tanggalJakarta(t)
    const shift: Shift = { id: uid('s-'), tanggal, urutan: urutanShift(semua, tanggal), kasir: o.kasir, ...(o.akunId ? { akunId: o.akunId } : {}), modalAwal: o.modalAwal, dibukaPada: t }
    await d.shift.add(shift)
    if (o.bahanAda?.length) await d.bahanHabis.bulkDelete(o.bahanAda)
    return { shift, pertama: semua.length === 0 }
  })
  // Minta penyimpanan permanen saat shift pertama (PRD 5.2). Di luar transaksi.
  if (hasil.pertama && typeof navigator !== 'undefined') navigator.storage?.persist?.().catch(() => {})
  return hasil
}
