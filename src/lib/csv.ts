/** Ekspor CSV (PRD 5.15): pemisah `;`, UTF-8 dengan BOM supaya Excel membaca huruf dengan benar. Murni. */
import { kanalById } from './harga'
import { judulGelas, ringkasKustom } from './gelas'
import { penjualan } from './laporan'
import { namaMetode } from './label'
import { formatJam, tanggalJakarta } from './waktu'
import type { Transaksi } from './tipe'

export const BOM = '\ufeff'

/** Kutip sel bila berisi pemisah, kutip, atau baris baru. Angka ditulis tanpa titik ribuan. */
export function sel(v: string | number | boolean | undefined | null): string {
  if (v === undefined || v === null) return ''
  const s = typeof v === 'boolean' ? (v ? 'ya' : 'tidak') : String(v)
  return /[;"\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function keCsv(baris: readonly (readonly (string | number | boolean | undefined | null)[])[]): string {
  return BOM + baris.map((b) => b.map(sel).join(';')).join('\r\n') + '\r\n'
}

const namaKanal = (id: Transaksi['kanal']) => (id === 'ambil' ? 'Ambil langsung' : kanalById(id).nama)
const waktu = (epoch: number) => `${tanggalJakarta(epoch)} ${formatJam(epoch)}`
const urut = (ts: readonly Transaksi[]) => [...ts].sort((a, b) => a.tanggal.localeCompare(b.tanggal) || a.nomor - b.nomor)

/** Satu baris per transaksi. */
export function csvTransaksi(transaksi: readonly Transaksi[]): string {
  const kepala = [
    'tanggal', 'nomor', 'dibayar', 'kasir', 'nama', 'kanal', 'nomor aplikasi', 'status', 'alasan batal', 'gelas',
    'total', 'penjualan', 'cara bayar', 'tunai', 'qris', 'aplikasi', 'kembalian', 'dikembalikan', 'stamp hp', 'stamp masuk', 'gelas gratis',
  ]
  return keCsv([
    kepala,
    ...urut(transaksi).map((t) => [
      t.tanggal,
      String(t.nomor).padStart(3, '0'),
      waktu(t.dibayarPada),
      t.kasir,
      t.nama,
      namaKanal(t.kanal),
      t.nomorAplikasi,
      t.status === 'dibatalkan' ? 'dibatalkan' : 'lunas',
      t.batal ? [t.batal.alasan, t.batal.catatan].filter(Boolean).join(': ') : '',
      t.gelas.filter((g) => !g.digantiOleh).length,
      t.total,
      penjualan(t),
      namaMetode(t.bayar.metode),
      t.bayar.tunai,
      t.bayar.qris,
      t.bayar.aplikasi,
      t.bayar.kembalian,
      t.pengembalian.reduce((a, p) => a + p.nominal, 0),
      t.stamp?.hp,
      t.stamp?.masuk,
      t.stamp?.pakai ?? false,
    ]),
  ])
}

/** Satu baris per gelas, termasuk gelas yang sudah diganti (ditandai). */
export function csvGelas(transaksi: readonly Transaksi[]): string {
  const kepala = ['tanggal', 'nomor', 'menu', 'ukuran', 'kustom', 'harga', 'dibayar', 'gratis', 'tambahan', 'status gelas', 'status transaksi', 'kanal']
  const baris = urut(transaksi).flatMap((t) =>
    t.gelas.map((g) => [
      t.tanggal,
      String(t.nomor).padStart(3, '0'),
      judulGelas({ ...g, besar: false }),
      g.tambahan ? '' : g.besar ? 'Besar' : 'Reguler',
      ringkasKustom(g),
      g.harga,
      g.dibayar,
      g.gratis,
      g.tambahan,
      g.digantiOleh ? 'diganti' : g.menggantikan ? 'pengganti' : 'aktif',
      t.status === 'dibatalkan' ? 'dibatalkan' : 'lunas',
      namaKanal(t.kanal),
    ]),
  )
  return keCsv([kepala, ...baris])
}

/** "braga-juice-transaksi-2026-12-23.csv" atau "braga-juice-transaksi-2026-12-17-sampai-2026-12-23.csv" */
export function namaFileCsv(jenis: 'transaksi' | 'gelas', dari: string, sampai = dari): string {
  return `braga-juice-${jenis}-${dari === sampai ? dari : `${dari}-sampai-${sampai}`}.csv`
}
