/** Shift, nomor antrian, dan hitung laci (PRD 5.2, 6.4). Murni. */
import { usaha } from '@/lib/katalog'
import { nomor as formatNomor } from './format'
import type { Kas, Shift, Transaksi } from './tipe'

/** Shift terbuka = shift tanpa ditutupPada. */
export const shiftTerbuka = (shifts: readonly Shift[]) => shifts.find((s) => s.ditutupPada === undefined)

/**
 * Nomor berikutnya pada tanggal usaha: lanjut dari nomor terbesar di tanggal itu,
 * jadi shift kedua di tanggal yang sama melanjutkan dan tanggal baru mulai dari 001.
 */
export function nomorBerikutnya(transaksi: readonly Pick<Transaksi, 'tanggal' | 'nomor'>[], tanggalUsaha: string): number {
  let maks = 0
  for (const t of transaksi) if (t.tanggal === tanggalUsaha && t.nomor > maks) maks = t.nomor
  return maks + 1
}

/** Urutan shift di tanggal usaha: 1 untuk shift pertama. */
export const urutanShift = (shifts: readonly Pick<Shift, 'tanggal'>[], tanggal: string) => shifts.filter((s) => s.tanggal === tanggal).length + 1

export interface BarisKembali {
  label: string
  nominal: number
}

export interface RincianLaci {
  modalAwal: number
  tunai: number
  kembali: BarisKembali[]
  totalKembali: number
  kasMasuk: number
  kasKeluar: number
  seharusnya: number
}

/**
 * seharusnya = modal + Σ bagian tunai transaksi shift ini (termasuk yang kemudian dibatalkan)
 *            − Σ pengembalian lewat laci yang keluar di shift ini
 *            + kas masuk aktif − kas keluar aktif.
 * `transaksi` boleh berisi transaksi dari shift lain: yang dipakai dari sana hanya pengembaliannya.
 */
export function rincianLaci(shift: Pick<Shift, 'id' | 'modalAwal'>, transaksi: readonly Transaksi[], kas: readonly Kas[]): RincianLaci {
  let tunai = 0
  const kembali: BarisKembali[] = []
  for (const t of transaksi) {
    if (t.shiftId === shift.id) tunai += t.bayar.tunai
    for (const p of t.pengembalian) {
      if (p.shiftId !== shift.id || p.lewat !== 'laci') continue
      kembali.push({ label: `${p.jenis === 'batal' ? 'batal' : 'ganti menu'} ${formatNomor(t.nomor)}`, nominal: p.nominal })
    }
  }
  const aktif = kas.filter((k) => k.shiftId === shift.id && !k.batal)
  const kasMasuk = aktif.filter((k) => k.jenis === 'masuk').reduce((a, k) => a + k.nominal, 0)
  const kasKeluar = aktif.filter((k) => k.jenis === 'keluar').reduce((a, k) => a + k.nominal, 0)
  const totalKembali = kembali.reduce((a, k) => a + k.nominal, 0)
  return { modalAwal: shift.modalAwal, tunai, kembali, totalKembali, kasMasuk, kasKeluar, seharusnya: shift.modalAwal + tunai - totalKembali + kasMasuk - kasKeluar }
}

export const selisih = (dihitung: number, seharusnya: number) => dihitung - seharusnya

/** Kunci pecahan: nilai uang kertas sebagai string, ditambah 'koin'. */
export const kunciPecahan = (): string[] => [...usaha().pecahan.map(String), 'koin']

export function totalPecahan(pecahan: Record<string, number>): number {
  return Object.entries(pecahan).reduce((a, [k, n]) => a + (k === 'koin' ? usaha().koin : Number(k)) * (n || 0), 0)
}
