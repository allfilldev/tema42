/** Penjualan dan laporan (PRD 6.3, 5.15, Storyboard 6). Murni. */
import { cariKanal, daftarKanal } from '@/lib/katalog'
import type { KanalId } from '@/lib/tipe'
import { judulGelas } from './gelas'
import { jamJakarta } from './waktu'
import type { Gelas, Shift, Transaksi } from './tipe'

const batal = (t: Transaksi) => t.status === 'dibatalkan'

/** Σ pengembalian karena ganti menu (semua jalur). */
export const kembaliGanti = (t: Transaksi) => t.pengembalian.filter((p) => p.jenis === 'ganti').reduce((a, p) => a + p.nominal, 0)

/** Σ pengembalian ganti menu yang keluar dari laci. */
const kembaliGantiLaci = (t: Transaksi) => t.pengembalian.filter((p) => p.jenis === 'ganti' && p.lewat === 'laci').reduce((a, p) => a + p.nominal, 0)

/** penjualan(t) = 0 bila batal, selain itu total − Σ pengembalian ganti. */
export const penjualan = (t: Transaksi) => (batal(t) ? 0 : t.total - kembaliGanti(t))

/** tunaiBersih(t) = 0 bila batal, selain itu bagian tunai − Σ pengembalian ganti lewat laci. Bisa negatif. */
export const tunaiBersih = (t: Transaksi) => (batal(t) ? 0 : t.bayar.tunai - kembaliGantiLaci(t))

export const qrisBersih = (t: Transaksi) => (batal(t) ? 0 : t.bayar.qris)

export const aplikasiBersih = (t: Transaksi) => (batal(t) ? 0 : t.bayar.aplikasi)

/** Nominal yang dikembalikan saat batal = penjualan saat itu. */
export const nominalBatal = (t: Transaksi) => t.total - kembaliGanti(t)

/** Gelas yang berlaku (bukan yang sudah diganti). */
export const gelasAktif = (t: Pick<Transaksi, 'gelas'>): Gelas[] => t.gelas.filter((g) => !g.digantiOleh)

/** Gelas yang mendapat stiker: gelas aktif yang bukan Tambahan. */
export const gelasStiker = (t: Pick<Transaksi, 'gelas'>): Gelas[] => gelasAktif(t).filter((g) => !g.tambahan)

export interface Laporan {
  penjualan: number
  transaksi: number
  gelas: number
  reguler: number
  besar: number
  tambahan: number
  /** per jam bayar (0 sampai 23) atau per tanggal usaha */
  grafik: { kunci: string; label: string; nilai: number }[]
  palingRamai?: { kunci: string; label: string; nilai: number }
  kanal: { id: KanalId; nama: string; nilai: number; jumlah: number }[]
  bayar: { tunai: number; qris: number; aplikasi: number }
  /** Σ pengembalian lewat laci dari transaksi di rentang ini */
  tunaiDikembalikan: number
  terlaris: { nama: string; jumlah: number }[]
  dibatalkan: { jumlah: number; nominal: number }
  diganti: { jumlah: number; kembali: number }
  selisihKas?: number
}

/**
 * Ringkasan untuk Laporan, berdasarkan tanggal usaha. `per` 'jam' untuk satu hari, 'hari' untuk rentang.
 * Transaksi batal keluar dari penjualan, gelas, kanal, dan cara bayar, lalu masuk hitungan "dibatalkan".
 */
export function buatLaporan(
  transaksi: readonly Transaksi[],
  opsi: { per: 'jam' | 'hari'; tanggal?: readonly string[]; shift?: readonly Shift[]; labelTanggal?: (t: string) => string },
): Laporan {
  const lunas = transaksi.filter((t) => !batal(t))
  const grafik = new Map<string, number>()
  if (opsi.per === 'hari') for (const d of opsi.tanggal ?? []) grafik.set(d, 0)

  // Kanal aktif selalu tampil; kanal nonaktif ikut bila ada transaksinya di rentang ini.
  const kanal = new Map<KanalId, { nilai: number; jumlah: number }>(daftarKanal().map((k) => [k.id, { nilai: 0, jumlah: 0 }]))
  const menu = new Map<string, number>()
  let reguler = 0
  let besar = 0
  let tambahan = 0
  let diganti = 0
  let kembali = 0
  const bayar = { tunai: 0, qris: 0, aplikasi: 0 }

  for (const t of lunas) {
    const p = penjualan(t)
    const kunci = opsi.per === 'jam' ? String(jamJakarta(t.dibayarPada)) : t.tanggal
    grafik.set(kunci, (grafik.get(kunci) ?? 0) + p)
    if (!kanal.has(t.kanal)) kanal.set(t.kanal, { nilai: 0, jumlah: 0 })
    const k = kanal.get(t.kanal)!
    k.nilai += p
    k.jumlah++
    bayar.tunai += tunaiBersih(t)
    bayar.qris += qrisBersih(t)
    bayar.aplikasi += aplikasiBersih(t)
    for (const g of gelasAktif(t)) {
      if (g.tambahan) tambahan++
      else if (g.besar) besar++
      else reguler++
      const n = judulGelas({ ...g, besar: false })
      menu.set(n, (menu.get(n) ?? 0) + 1)
    }
    const ganti = t.gelas.filter((g) => g.menggantikan).length
    diganti += ganti
    kembali += kembaliGanti(t)
  }

  const dibatal = transaksi.filter(batal)
  const tunaiDikembalikan = transaksi.reduce((a, t) => a + t.pengembalian.filter((p) => p.lewat === 'laci').reduce((x, p) => x + p.nominal, 0), 0)

  let urutGrafik = [...grafik.entries()]
  if (opsi.per === 'jam') {
    // tampilkan rentang jam yang ada penjualan, minimal 10.00 sampai 20.00
    const jam = urutGrafik.map(([k]) => Number(k))
    const awal = Math.min(10, ...jam)
    const akhir = Math.max(20, ...jam)
    urutGrafik = Array.from({ length: akhir - awal + 1 }, (_, i) => [String(awal + i), grafik.get(String(awal + i)) ?? 0] as [string, number])
  } else urutGrafik.sort(([a], [b]) => a.localeCompare(b))

  const grafikAkhir = urutGrafik.map(([kunci, nilai]) => ({
    kunci,
    label: opsi.per === 'jam' ? kunci.padStart(2, '0') : (opsi.labelTanggal?.(kunci) ?? kunci),
    nilai,
  }))
  const palingRamai = grafikAkhir.reduce<Laporan['palingRamai']>((m, x) => (x.nilai > 0 && (!m || x.nilai > m.nilai) ? x : m), undefined)

  const tanggalSet = new Set(opsi.tanggal ?? transaksi.map((t) => t.tanggal))
  const shiftTutup = (opsi.shift ?? []).filter((s) => s.selisih !== undefined && tanggalSet.has(s.tanggal))

  return {
    penjualan: lunas.reduce((a, t) => a + penjualan(t), 0),
    transaksi: lunas.length,
    gelas: reguler + besar + tambahan,
    reguler,
    besar,
    tambahan,
    grafik: grafikAkhir,
    palingRamai,
    kanal: [...kanal.entries()].map(([id, x]) => ({ id, nama: cariKanal(id).id === id ? cariKanal(id).nama : id, ...x })),
    bayar,
    tunaiDikembalikan,
    terlaris: [...menu.entries()].map(([nama, jumlah]) => ({ nama, jumlah })).sort((a, b) => b.jumlah - a.jumlah || a.nama.localeCompare(b.nama)),
    dibatalkan: { jumlah: dibatal.length, nominal: dibatal.reduce((a, t) => a + nominalBatal(t), 0) },
    diganti: { jumlah: diganti, kembali },
    selisihKas: shiftTutup.length ? shiftTutup.reduce((a, s) => a + (s.selisih ?? 0), 0) : undefined,
  }
}
