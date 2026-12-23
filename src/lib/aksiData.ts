'use client'
/** Aksi data dari Info, Laporan, dan layar penuh: unduh cadangan, CSV, reset demo. */
import { db } from './db'
import { buatCadangan, namaFileCadangan, tandaiDicadangkan } from './cadangan'
import { csvGelas, csvTransaksi, namaFileCsv } from './csv'
import { muatDemo } from './demo'
import { unduhFile } from './unduh'
import { tanggalJakarta } from './waktu'
import { useKeranjang } from '@/store/keranjang'
import { useUi } from '@/store/ui'

export async function unduhCadangan(): Promise<void> {
  const f = await buatCadangan()
  unduhFile(namaFileCadangan(), JSON.stringify(f, null, 2), 'application/json')
  useUi.getState().setCadanganDiunduh(true)
  // Saat penyimpanan penuh, catatan waktu ini bisa gagal ditulis. Cadangannya tetap terunduh.
  await tandaiDicadangkan().catch(() => undefined)
}

/** CSV transaksi atau gelas. Tanpa `tanggal`: semua data di perangkat ini. */
export async function unduhCsv(jenis: 'transaksi' | 'gelas', tanggal?: readonly string[]): Promise<number> {
  const d = db()
  const ts = tanggal ? await d.transaksi.where('tanggal').anyOf([...tanggal]).toArray() : await d.transaksi.toArray()
  if (!ts.length) {
    useUi.getState().tampilkanToast('Belum ada transaksi untuk diekspor.')
    return 0
  }
  const tgl = ts.map((t) => t.tanggal).sort()
  const dari = tanggal ? [...tanggal].sort()[0] : tgl[0]
  const sampai = tanggal ? [...tanggal].sort()[tanggal.length - 1] : tgl[tgl.length - 1]
  unduhFile(namaFileCsv(jenis, dari ?? tanggalJakarta(Date.now()), sampai), jenis === 'transaksi' ? csvTransaksi(ts) : csvGelas(ts), 'text/csv;charset=utf-8')
  return ts.length
}

/** Reset data demo: semua data diganti data contoh, keranjang dikosongkan. */
export async function resetDemo(): Promise<void> {
  await muatDemo()
  useKeranjang.getState().kosongkan()
}
