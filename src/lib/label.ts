import { kanalById } from './harga'
import type { Transaksi } from './tipe'

/** Label pesanan di antrian dan stiker: nama pembeli, atau "Ojol A 4821" untuk kanal ojol (PRD 5.5). */
export function labelPesanan(t: Pick<Transaksi, 'nama' | 'kanal' | 'nomorAplikasi'>): string {
  if (t.kanal !== 'ambil') return `${kanalById(t.kanal).nama} ${t.nomorAplikasi ?? ''}`.trim()
  return t.nama
}

const NAMA_METODE = { tunai: 'Tunai', qris: 'QRIS', campur: 'Campur', aplikasi: 'Lewat aplikasi' } as const
export const namaMetode = (m: Transaksi['bayar']['metode']) => NAMA_METODE[m]
