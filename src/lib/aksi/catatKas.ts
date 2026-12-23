import { db } from '../db'
import { uid } from '../id'
import type { Kas } from '../tipe'
import { AksiGagal, sekarang, wajibShift } from './umum'

/** Kas masuk atau keluar di shift terbuka. Tidak masuk penjualan (PRD 5.14). */
export async function catatKas(o: { jenis: Kas['jenis']; nominal: number; keterangan: string }): Promise<Kas> {
  if (!Number.isInteger(o.nominal) || o.nominal <= 0) throw new AksiGagal('Isi nominalnya.')
  if (!o.keterangan.trim()) throw new AksiGagal('Pilih atau tulis keterangan.')
  const d = db()
  return d.transaction('rw', [d.shift, d.kas], async () => {
    const s = await wajibShift(d)
    const k: Kas = { id: uid('k-'), shiftId: s.id, tanggal: s.tanggal, jenis: o.jenis, nominal: o.nominal, keterangan: o.keterangan.trim().slice(0, 40), pada: sekarang() }
    await d.kas.add(k)
    return k
  })
}

/** Kas yang salah catat dibatalkan dengan alasan, hanya selama shift-nya masih terbuka. */
export async function batalkanKas(o: { id: string; alasan: string }): Promise<void> {
  if (!o.alasan.trim()) throw new AksiGagal('Tulis alasannya.')
  const d = db()
  await d.transaction('rw', [d.shift, d.kas], async () => {
    const k = await d.kas.get(o.id)
    if (!k) throw new AksiGagal('Catatan kas tidak ditemukan.')
    if (k.batal) throw new AksiGagal('Catatan kas ini sudah dibatalkan.')
    const s = await d.shift.get(k.shiftId)
    if (s?.ditutupPada) throw new AksiGagal('Shift-nya sudah ditutup.')
    await d.kas.update(k.id, { batal: { alasan: o.alasan.trim(), pada: sekarang() } })
  })
}
