import { usaha } from '@/lib/katalog'
import { db } from '../db'
import { uid } from '../id'
import { nominalBatal } from '../laporan'
import { saldoSaatDibatal } from '../stamp'
import type { LewatKembali, Transaksi } from '../tipe'
import { AksiGagal, sekarang, shiftTerbukaDi } from './umum'

export type LewatBatal = Exclude<LewatKembali, 'aplikasi'>

/** Pilihan bawaan: tunai dari laci bila ada bagian tunai, selain itu transfer (PRD 5.13). */
export const lewatBawaan = (t: Pick<Transaksi, 'bayar'>): LewatBatal => (t.bayar.tunai > 0 ? 'laci' : 'transfer')

/**
 * Batalkan transaksi (PRD 5.13): keluar dari antrian, layar pembeli, dan penjualan; stamp ditarik;
 * nomor tidak dipakai ulang. Nominal dikembalikan = penjualan saat itu.
 */
export async function batalkan(o: { trxId: string; alasan: string; catatan?: string; lewat?: LewatBatal }): Promise<Transaksi> {
  if (!(usaha().alasanBatal as readonly string[]).includes(o.alasan)) throw new AksiGagal('Pilih alasan dulu.')
  if (o.alasan === 'Lainnya' && !o.catatan?.trim()) throw new AksiGagal('Tulis alasannya.')
  const d = db()
  return d.transaction('rw', [d.shift, d.transaksi, d.stamp], async () => {
    const t = await d.transaksi.get(o.trxId)
    if (!t) throw new AksiGagal('Transaksi tidak ditemukan.')
    if (t.status === 'dibatalkan') throw new AksiGagal('Transaksi ini sudah dibatalkan.')
    const shift = await shiftTerbukaDi(d)
    const lewat: LewatKembali = t.bayar.metode === 'aplikasi' ? 'aplikasi' : (o.lewat ?? lewatBawaan(t))
    if (lewat === 'laci' && !shift) throw new AksiGagal('Buka shift dulu untuk mengembalikan uang dari laci.')
    const nominal = nominalBatal(t)
    const pada = sekarang()
    const alasan = o.alasan === 'Lainnya' ? o.catatan!.trim() : o.alasan
    const pengembalian = [...t.pengembalian]
    if (nominal > 0) pengembalian.push({ id: uid('p-'), jenis: 'batal', nominal, lewat, alasan, shiftId: shift?.id ?? t.shiftId, pada })

    if (t.stamp?.hp) {
      const k = await d.stamp.get(t.stamp.hp)
      if (k) await d.stamp.update(k.hp, { saldo: saldoSaatDibatal(k.saldo, t.stamp.pakai, t.stamp.masuk) })
    }
    const ubah: Partial<Transaksi> = {
      status: 'dibatalkan',
      antrian: 'diambil',
      batal: { alasan: o.alasan, ...(o.catatan?.trim() ? { catatan: o.catatan.trim() } : {}), pada },
      pengembalian,
    }
    await d.transaksi.update(t.id, ubah)
    return { ...t, ...ubah } as Transaksi
  })
}

/** Selesaikan pengembalian berstatus Belum: ubah lewat, shiftId, dan pada (PRD 6.3). */
export async function catatPengembalian(o: { trxId: string; pengembalianId: string; lewat: 'laci' | 'transfer' }): Promise<Transaksi> {
  const d = db()
  return d.transaction('rw', [d.shift, d.transaksi], async () => {
    const t = await d.transaksi.get(o.trxId)
    if (!t) throw new AksiGagal('Transaksi tidak ditemukan.')
    const shift = await shiftTerbukaDi(d)
    if (o.lewat === 'laci' && !shift) throw new AksiGagal('Buka shift dulu untuk mengembalikan uang dari laci.')
    const p = t.pengembalian.find((x) => x.id === o.pengembalianId)
    if (!p || p.lewat !== 'belum') throw new AksiGagal('Pengembalian ini sudah dicatat.')
    const pengembalian = t.pengembalian.map((x) => (x.id === p.id ? { ...x, lewat: o.lewat, shiftId: shift?.id ?? x.shiftId, pada: sekarang() } : x))
    await d.transaksi.update(t.id, { pengembalian })
    return { ...t, pengembalian }
  })
}
