import { db } from '../db'
import { rincianLaci, totalPecahan, type RincianLaci } from '../shift'
import type { Shift } from '../tipe'
import { AksiGagal, sekarang, wajibShift } from './umum'

/** Rincian laci shift terbuka saat ini, untuk layar Tutup shift. */
export async function hitungLaciSekarang(): Promise<{ shift: Shift; rincian: RincianLaci } | undefined> {
  const d = db()
  return d.transaction('r', [d.shift, d.transaksi, d.kas], async () => {
    const shift = (await d.shift.toArray()).find((s) => !s.ditutupPada)
    if (!shift) return undefined
    return { shift, rincian: await rincianDi(shift) }
  })
}

async function rincianDi(shift: Shift) {
  const d = db()
  // Pengembalian bisa menempel di transaksi shift mana pun, jadi semua transaksi dibaca.
  const transaksi = await d.transaksi.filter((t) => t.shiftId === shift.id || t.pengembalian.some((p) => p.shiftId === shift.id)).toArray()
  const kas = await d.kas.where('shiftId').equals(shift.id).toArray()
  return rincianLaci(shift, transaksi, kas)
}

/**
 * Tutup shift (PRD 5.14): angka shift disimpan permanen. Pesanan yang masih di antrian tetap ada.
 * Isi `pecahan` (per pecahan) atau `dihitung` (total langsung).
 */
export async function tutupShift(o: { pecahan?: Record<string, number>; dihitung?: number; catatan?: string }): Promise<Shift> {
  const d = db()
  return d.transaction('rw', [d.shift, d.transaksi, d.kas], async () => {
    const shift = await wajibShift(d)
    const dihitung = o.pecahan ? totalPecahan(o.pecahan) : o.dihitung
    if (dihitung === undefined || !Number.isInteger(dihitung) || dihitung < 0) throw new AksiGagal('Hitung uang di laci dulu.')
    const r = await rincianDi(shift)
    const ubah: Partial<Shift> = {
      ditutupPada: sekarang(),
      ...(o.pecahan ? { pecahan: o.pecahan } : {}),
      dihitung,
      seharusnya: r.seharusnya,
      selisih: dihitung - r.seharusnya,
      ...(o.catatan?.trim() ? { catatan: o.catatan.trim() } : {}),
    }
    await d.shift.update(shift.id, ubah)
    return { ...shift, ...ubah }
  })
}
