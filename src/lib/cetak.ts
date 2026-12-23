'use client'
/**
 * Cetak lewat dialog cetak browser (PRD 5.10). Tanpa iframe: isi dipasang di `AreaCetak`
 * (satu-satunya yang tampil saat @media print), `@page` dipasang sesuai jenis, lalu window.print().
 * Dibersihkan saat `afterprint`.
 */
import { create } from 'zustand'
import { db } from './db'
import { halamanStiker, type HalamanStiker } from './stiker'
import { rincianLaci, type RincianLaci } from './shift'
import { buatLaporan, type Laporan } from './laporan'
import { useUi } from '@/store/ui'
import type { Shift, Transaksi } from './tipe'

export interface DataRingkasan {
  shift: Shift
  rincian: RincianLaci
  laporan: Laporan
}

export type IsiCetak =
  | { jenis: 'stiker'; halaman: HalamanStiker[] }
  | { jenis: 'struk'; t: Transaksi }
  | { jenis: 'ringkasan'; data: DataRingkasan }

export const useCetak = create<{ isi: IsiCetak | null }>(() => ({ isi: null }))

const UKURAN: Record<IsiCetak['jenis'], string> = {
  stiker: '40mm 30mm',
  struk: '58mm auto',
  ringkasan: '58mm auto',
}

const tungguGambar = () => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())))

// Satu cetakan dalam satu waktu: stiker dulu, struk setelah dialog stiker ditutup.
let antrean: Promise<void> = Promise.resolve()

function cetak(isi: IsiCetak): Promise<void> {
  const jalan = antrean.then(async () => {
    useCetak.setState({ isi })
    const gaya = document.createElement('style')
    gaya.dataset.cetak = isi.jenis
    gaya.textContent = `@page { size: ${UKURAN[isi.jenis]}; margin: 0 }`
    document.head.append(gaya)
    await tungguGambar()
    await document.fonts.ready
    await new Promise<void>((selesai) => {
      let beres = false
      const bersih = () => {
        if (beres) return
        beres = true
        window.removeEventListener('afterprint', bersih)
        clearTimeout(cadangan)
        gaya.remove()
        useCetak.setState({ isi: null })
        selesai()
      }
      window.addEventListener('afterprint', bersih)
      // Sebagian browser HP tidak mengirim afterprint: bersihkan setelah 2 menit.
      const cadangan = setTimeout(bersih, 120_000)
      try {
        window.print()
      } catch {
        bersih()
      }
    })
  })
  antrean = jalan.catch(() => undefined)
  return jalan
}

/** Stiker 40 × 30 mm, satu halaman per gelas. `gelasIds` untuk cetak ulang sebagian. */
export async function cetakStiker(t: Transaksi, gelasIds?: string[]): Promise<void> {
  const halaman = halamanStiker(t, gelasIds)
  if (!halaman.length) {
    useUi.getState().tampilkanToast('Pesanan ini tidak punya gelas yang mendapat stiker.')
    return
  }
  return cetak({ jenis: 'stiker', halaman })
}

/** Struk 58 mm. */
export function cetakStruk(t: Transaksi): Promise<void> {
  return cetak({ jenis: 'struk', t })
}

/** Ringkasan shift 58 mm setelah tutup shift. */
export async function cetakRingkasanShift(shift: Shift): Promise<void> {
  const d = db()
  const [transaksi, kembali, kas] = await Promise.all([
    d.transaksi.where('shiftId').equals(shift.id).toArray(),
    d.transaksi.filter((t) => t.shiftId !== shift.id && t.pengembalian.some((p) => p.shiftId === shift.id)).toArray(),
    d.kas.where('shiftId').equals(shift.id).toArray(),
  ])
  const data: DataRingkasan = {
    shift,
    rincian: rincianLaci(shift, [...transaksi, ...kembali], kas),
    laporan: buatLaporan(transaksi, { per: 'jam' }),
  }
  return cetak({ jenis: 'ringkasan', data })
}
