import { db } from '../db'
import { uid } from '../id'
import { daftarPengganti, lewatPengembalianGanti } from '../gantiMenu'
import type { BahanId, Gelas, Pengembalian, Transaksi } from '../tipe'
import { AksiGagal, sekarang, wajibShift } from './umum'

/**
 * Ganti menu setelah dibayar (PRD 5.8). Gelas lama dicoret (digantiOleh), gelas baru disisipkan
 * di bawahnya. Selisih dikembalikan tunai dari laci, kecuali dibayar lewat aplikasi. Stamp tidak berubah.
 */
export async function gantiMenu(o: { trxId: string; gelasId: string; slugBaru: string }): Promise<{ transaksi: Transaksi; gelas: Gelas; selisih: number }> {
  const d = db()
  return d.transaction('rw', [d.shift, d.transaksi, d.bahanHabis], async () => {
    const shift = await wajibShift(d)
    const t = await d.transaksi.get(o.trxId)
    if (!t) throw new AksiGagal('Transaksi tidak ditemukan.')
    if (t.status === 'dibatalkan') throw new AksiGagal('Transaksi ini sudah dibatalkan.')
    const i = t.gelas.findIndex((g) => g.id === o.gelasId)
    const lama = t.gelas[i]
    if (!lama || lama.digantiOleh) throw new AksiGagal('Gelas ini sudah diganti.')
    const habis = (await d.bahanHabis.toArray()).map((b) => b.bahan as BahanId)
    const p = daftarPengganti(lama, t.kanal, habis).find((x) => x.gelas.menu === o.slugBaru)
    if (!p) throw new AksiGagal('Menu ini tidak bisa dipakai sebagai pengganti.')

    const baru: Gelas = { ...p.gelas, id: uid('g-'), selesai: false }
    const gelas = [...t.gelas]
    gelas[i] = { ...lama, digantiOleh: baru.id }
    gelas.splice(i + 1, 0, baru)

    const pengembalian = [...t.pengembalian]
    const lewat = lewatPengembalianGanti(t.bayar.metode)
    if (lewat && p.selisih > 0) {
      const k: Pengembalian = { id: uid('p-'), jenis: 'ganti', nominal: p.selisih, lewat, alasan: 'Bahan habis', shiftId: shift.id, pada: sekarang() }
      pengembalian.push(k)
    }
    await d.transaksi.update(t.id, { gelas, pengembalian })
    return { transaksi: { ...t, gelas, pengembalian }, gelas: baru, selisih: p.selisih }
  })
}
