/** Halaman stiker 40 × 30 mm (PRD 5.10). Murni, supaya bisa diuji tanpa browser. */
import { judulGelas, ringkasKustom } from './gelas'
import { gelasStiker } from './laporan'
import { labelPesanan } from './label'
import type { Gelas, Transaksi } from './tipe'

/** Ukuran huruf kustom yang dicoba, dari yang terbesar. Paling kecil 7 pt. */
export const UKURAN_KUSTOM = [10, 9, 8, 7] as const

/** Lebar isi stiker ±35 mm ≈ 99 pt. Huruf kapital tebal rata-rata ±0,62 em. */
const LEBAR_PT = 99
const RASIO_HURUF = 0.58
/** Tinggi area kustom di bawah nomor, nama, dan menu: ±33 pt (diukur di pratinjau cetak Chrome). */
const TINGGI_PERTAMA = 33
const TINGGI_LANJUTAN = 33
/** Spasi tak terputus: "+ chia" tidak dipisah di akhir baris. */
const NBSP = '\u00a0'
const SPASI_BARIS = 1.12

const hurufPerBaris = (pt: number) => Math.floor(LEBAR_PT / (RASIO_HURUF * pt))
const barisMuat = (pt: number, tinggi: number) => Math.max(1, Math.floor(tinggi / (pt * SPASI_BARIS)))

/** Bungkus kata ke baris dengan lebar `n` huruf (spasi biasa saja yang boleh dipatahkan). Kata yang lebih panjang dari satu baris dipotong. */
export function bungkus(teks: string, n: number): string[] {
  const baris: string[] = []
  let kini = ''
  for (const kata of teks.split(/[ \t\n]+/).filter(Boolean)) {
    let k = kata
    while (k.length > n) {
      if (kini) baris.push(kini)
      kini = ''
      baris.push(k.slice(0, n))
      k = k.slice(n)
    }
    if (!kini) kini = k
    else if (kini.length + 1 + k.length <= n) kini += ' ' + k
    else {
      baris.push(kini)
      kini = k
    }
  }
  if (kini) baris.push(kini)
  return baris
}

export interface BagianKustom {
  teks: string
  pt: number
}

/**
 * Kustom tidak boleh dipotong: huruf mengecil sampai 7 pt; bila masih tidak muat,
 * sisanya lanjut ke stiker berikutnya bertanda "lanjutan".
 */
export function bagiKustom(kustom: string): BagianKustom[] {
  const teks = kustom.trim().toUpperCase().replace(/\+ /g, `+${NBSP}`)
  if (!teks) return [{ teks: '', pt: UKURAN_KUSTOM[0] }]
  for (const pt of UKURAN_KUSTOM) {
    if (bungkus(teks, hurufPerBaris(pt)).length <= barisMuat(pt, TINGGI_PERTAMA)) return [{ teks, pt }]
  }
  const pt = UKURAN_KUSTOM[UKURAN_KUSTOM.length - 1]
  const baris = bungkus(teks, hurufPerBaris(pt))
  const hasil: BagianKustom[] = []
  let i = barisMuat(pt, TINGGI_PERTAMA)
  hasil.push({ teks: baris.slice(0, i).join(' '), pt })
  const lanjut = barisMuat(pt, TINGGI_LANJUTAN)
  for (; i < baris.length; i += lanjut) hasil.push({ teks: baris.slice(i, i + lanjut).join(' '), pt })
  return hasil
}

export interface HalamanStiker {
  kunci: string
  nomor: number
  label: string
  menu: string
  kustom: string
  pt: number
  ke: number
  dari: number
  lanjutan: boolean
}

/** Nama menu di stiker: racik ditulis "RACIK: Mangga Jeruk". */
export const menuStiker = (g: Gelas) => (g.menu === 'racik' ? judulGelas(g).replace(/^Racik /, 'RACIK: ') : judulGelas(g))

/**
 * Satu halaman per gelas yang mendapat stiker (bukan Tambahan). "1 dari 5" menghitung gelas itu saja.
 * `gelasIds` membatasi gelas yang dicetak tanpa mengubah urutan "ke".
 */
export function halamanStiker(t: Transaksi, gelasIds?: readonly string[]): HalamanStiker[] {
  const semua = gelasStiker(t)
  const label = labelPesanan(t)
  const hasil: HalamanStiker[] = []
  semua.forEach((g, i) => {
    if (gelasIds && !gelasIds.includes(g.id)) return
    bagiKustom(ringkasKustom(g)).forEach((b, j) =>
      hasil.push({ kunci: `${g.id}-${j}`, nomor: t.nomor, label, menu: menuStiker(g), kustom: b.teks, pt: b.pt, ke: i + 1, dari: semua.length, lanjutan: j > 0 }),
    )
  })
  return hasil
}
