/**
 * Data contoh (PRD 5.17). RNG dengan seed tetap, jadi hasilnya sama setiap kali untuk `sekarang` yang sama.
 * Waktu dibuat relatif terhadap sekarang supaya lama tunggu di antrian masuk akal kapan pun dibuka.
 */
import { daftarMenu, daftarTopping, denganKatalog, KATALOG_BAWAAN, racik, usaha } from '@/lib/katalog'
import type { BahanId, KanalId } from '@/lib/tipe'
import { kanalById, total as hitungTotal } from './harga'
import { lengkapiGelas } from './gelas'
import { bagianTunai } from './bayar'
import { rincianLaci } from './shift'
import { epochJakarta, tambahHari, tanggalJakarta } from './waktu'
import { db, TABEL } from './db'
import type { Gelas, GelasDraf, KartuStamp, Kas, Meta, MetodeBayar, Shift, StatusAntrian, Transaksi } from './tipe'

const MENIT = 60_000
const HARI_MS = 24 * 60 * MENIT

function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export interface DataDemo {
  shift: Shift[]
  transaksi: Transaksi[]
  kas: Kas[]
  stamp: KartuStamp[]
  bahanHabis: never[]
  meta: Meta[]
}

type Rng = () => number
const pilihBobot = <T,>(r: Rng, xs: readonly (readonly [T, number])[]): T => {
  const jum = xs.reduce((a, [, b]) => a + b, 0)
  let x = r() * jum
  for (const [v, b] of xs) if ((x -= b) < 0) return v
  return xs[xs.length - 1][0]
}
const acak = (r: Rng, a: number, b: number) => a + Math.floor(r() * (b - a + 1))

const bobotMenu = (): [string, number][] => daftarMenu().map((m) => [
  m.slug,
  { 'jus-alpukat': 9, 'jus-mangga': 8, 'stroberi-pisang': 7, 'jus-jeruk': 6, 'jus-jambu': 5, 'alpukat-kopi': 5, 'mangga-yogurt': 4 }[m.slug] ??
    (m.kategori === 'tambahan' ? 1.2 : 2.5),
])

const BOBOT_JAM: [number, number][] = [[10, 4], [11, 5], [12, 6], [13, 6], [14, 7], [15, 11], [16, 12], [17, 11], [18, 9], [19, 6], [20, 4]]

function gelasAcak(r: Rng, id: string): GelasDraf {
  if (r() < 0.03) {
    const n = r() < 0.6 ? 2 : 3
    const buah: BahanId[] = []
    while (buah.length < n) {
      const b = racik().buah[acak(r, 0, racik().buah.length - 1)].id
      if (!buah.includes(b)) buah.push(b)
    }
    return { id, menu: 'racik', buah, besar: r() < 0.3, gula: 'normal', es: 'normal', topping: [], catatan: [], gratis: false }
  }
  const menu = pilihBobot(r, bobotMenu())
  return {
    id,
    menu,
    besar: r() < 0.3,
    gula: pilihBobot(r, [['normal', 77], ['sedikit', 15], ['tanpa', 8]] as const),
    es: pilihBobot(r, [['normal', 80], ['sedikit', 12], ['tanpa', 8]] as const),
    topping: r() < 0.15 ? [daftarTopping()[acak(r, 0, daftarTopping().length - 1)].id] : [],
    catatan: r() < 0.05 ? ['es-dipisah'] : [],
    gratis: false,
  }
}

/** Uang yang diterima: kadang pas, kadang dibulatkan ke pecahan besar. */
function uangAcak(r: Rng, tunai: number): number[] {
  if (tunai <= 0) return []
  const x = r()
  if (x < 0.3) return [tunai]
  for (const p of x < 0.6 ? [10_000, 20_000, 50_000, 100_000] : [50_000, 100_000]) if (p >= tunai) return [p]
  return [Math.ceil(tunai / 50_000) * 50_000]
}

function buatTransaksi(o: {
  id: string
  nomor: number
  shift: Shift
  nama: string
  kanal: KanalId
  nomorAplikasi?: string
  gelas: GelasDraf[]
  metode: MetodeBayar
  qris?: number
  uang?: number[]
  r?: Rng
  pada: number
  antrian: StatusAntrian
  stamp?: Transaksi['stamp']
}): Transaksi {
  const kanal = kanalById(o.kanal)
  const gelas: Gelas[] = o.gelas.map((g) => lengkapiGelas(g, kanal))
  const total = hitungTotal(o.gelas, kanal)
  const tunai = bagianTunai(o.metode, total, o.qris ?? 0)
  const uang = o.uang ?? (o.r ? uangAcak(o.r, tunai) : tunai ? [tunai] : [])
  const diracik = o.antrian !== 'menunggu' ? o.pada + 2 * MENIT : undefined
  const dipanggil = o.antrian === 'siap' || o.antrian === 'diambil' ? o.pada + 6 * MENIT : undefined
  return {
    id: o.id,
    nomor: o.nomor,
    tanggal: o.shift.tanggal,
    shiftId: o.shift.id,
    kasir: o.shift.kasir,
    nama: o.nama,
    kanal: o.kanal,
    ...(o.nomorAplikasi ? { nomorAplikasi: o.nomorAplikasi } : {}),
    gelas,
    total,
    bayar: {
      metode: o.metode,
      tunai,
      qris: o.metode === 'qris' ? total : o.metode === 'campur' ? (o.qris ?? 0) : 0,
      aplikasi: o.metode === 'aplikasi' ? total : 0,
      uang,
      kembalian: Math.max(0, uang.reduce((a, b) => a + b, 0) - tunai),
    },
    pengembalian: [],
    ...(o.stamp ? { stamp: o.stamp } : {}),
    status: 'lunas',
    antrian: o.antrian,
    dibayarPada: o.pada,
    ...(diracik ? { diracikPada: diracik } : {}),
    ...(dipanggil ? { dipanggilPada: dipanggil } : {}),
    ...(o.antrian === 'diambil' ? { diambilPada: o.pada + 8 * MENIT } : {}),
  }
}

const NAMA = ['Andi', 'Bela', 'Citra', 'Dewi', 'Eko', 'Fajar', 'Gita', 'Hana', 'Indra', 'Joko', 'Kiki', 'Laras', 'Maya', 'Nina', 'Oki', 'Putri', 'Rani', 'Sinta', 'Tari', 'Umar', 'Vina', 'Wati', 'Yudi', 'Zaki', '']

/** Satu hari histori: satu shift yang sudah ditutup. */
function hariLalu(r: Rng, tanggal: string, urutHari: number): { shift: Shift; transaksi: Transaksi[]; kas: Kas[] } {
  const kasir = urutHari % 4 === 3 ? 'Pemilik' : 'Wulan'
  const shift: Shift = { id: `demo-s-${tanggal}`, tanggal, urutan: 1, kasir, modalAwal: usaha().modal.bawaan, dibukaPada: epochJakarta(tanggal, 9, 50 + acak(r, 0, 9)) }
  const n = acak(r, 50, 80)
  const waktu = Array.from({ length: n }, () => epochJakarta(tanggal, pilihBobot(r, BOBOT_JAM), acak(r, 0, 59))).sort((a, b) => a - b)
  const transaksi = waktu.map((pada, i) => {
    const id = `demo-t-${tanggal}-${i + 1}`
    const jumlah = pilihBobot(r, [[1, 55], [2, 30], [3, 10], [4, 4], [5, 1]] as const)
    const gelas = Array.from({ length: jumlah }, (_, j) => gelasAcak(r, `${id}-g${j}`))
    const ojol = r() < 0.18
    const kanal: KanalId = ojol ? (r() < 0.6 ? 'ojolA' : 'ojolB') : 'ambil'
    const metode: MetodeBayar = ojol ? 'aplikasi' : pilihBobot(r, [['tunai', 45], ['qris', 35], ['campur', 2]] as const)
    const tot = hitungTotal(gelas, kanalById(kanal))
    const qris = metode === 'campur' ? Math.max(1_000, Math.floor((tot * 0.6) / 1_000) * 1_000) : undefined
    return buatTransaksi({
      id, nomor: i + 1, shift, nama: ojol ? '' : NAMA[acak(r, 0, NAMA.length - 1)], kanal,
      nomorAplikasi: ojol ? String(acak(r, 1000, 9999)) : undefined, gelas, metode, qris, r, pada, antrian: 'diambil',
    })
  })

  // Sesekali satu transaksi tunai dibatalkan dan uangnya kembali dari laci.
  if (r() < 0.5) {
    const t = transaksi.find((x, i) => i > 10 && x.bayar.metode === 'tunai')
    if (t) {
      const pada = t.dibayarPada + 3 * MENIT
      t.status = 'dibatalkan'
      t.antrian = 'diambil'
      t.batal = { alasan: usaha().alasanBatal[acak(r, 0, 3)], pada }
      t.pengembalian = [{ id: `${t.id}-p`, jenis: 'batal', nominal: t.total, lewat: 'laci', alasan: t.batal.alasan, shiftId: shift.id, pada }]
    }
  }

  const kas: Kas[] = []
  if (r() < 0.6) kas.push({ id: `demo-k-${tanggal}-1`, shiftId: shift.id, tanggal, jenis: 'masuk', nominal: 50_000, keterangan: 'Tambah receh', pada: shift.dibukaPada + 7 * MENIT })
  if (r() < 0.7) kas.push({ id: `demo-k-${tanggal}-2`, shiftId: shift.id, tanggal, jenis: 'keluar', nominal: 20_000, keterangan: 'Es batu', pada: epochJakarta(tanggal, 14, acak(r, 0, 59)) })
  if (r() < 0.3) kas.push({ id: `demo-k-${tanggal}-3`, shiftId: shift.id, tanggal, jenis: 'keluar', nominal: 22_000, keterangan: 'Galon', pada: epochJakarta(tanggal, 12, acak(r, 0, 59)) })

  const { seharusnya } = rincianLaci(shift, transaksi, kas)
  const selisih = acak(r, -5, 5) * 1_000
  Object.assign(shift, { ditutupPada: epochJakarta(tanggal, 21, acak(r, 0, 9)), dihitung: seharusnya + selisih, seharusnya, selisih })
  return { shift, transaksi, kas }
}

const g = (id: string, menu: string, ubah: Partial<GelasDraf> = {}): GelasDraf => ({
  id, menu, besar: false, gula: 'normal', es: 'normal', topping: [], catatan: [], gratis: false, ...ubah,
})

/** Hari ini: shift terbuka oleh Wulan, 24 transaksi. 016 sampai 024 mengikuti canvas. */
function hariIni(r: Rng, sekarang: number): { shift: Shift; transaksi: Transaksi[]; kas: Kas[] } {
  const tanggal = tanggalJakarta(sekarang)
  const m = (menit: number) => sekarang - menit * MENIT
  const shift: Shift = { id: `demo-s-${tanggal}`, tanggal, urutan: 1, kasir: 'Wulan', modalAwal: usaha().modal.bawaan, dibukaPada: m(389) }
  const t: Transaksi[] = []

  // 001 sampai 015: sudah diambil
  for (let i = 1; i <= 15; i++) {
    const id = `demo-t-${tanggal}-${i}`
    const jumlah = pilihBobot(r, [[1, 60], [2, 30], [3, 10]] as const)
    const metode = pilihBobot(r, [['tunai', 50], ['qris', 40]] as const)
    t.push(buatTransaksi({
      id, nomor: i, shift, nama: NAMA[acak(r, 0, NAMA.length - 1)], kanal: 'ambil',
      gelas: Array.from({ length: jumlah }, (_, j) => gelasAcak(r, `${id}-g${j}`)), metode, r,
      pada: m(380 - (i - 1) * 24), antrian: 'diambil',
    }))
  }

  const id = (n: number) => `demo-t-${tanggal}-${n}`
  const tambah = (n: number, o: Omit<Parameters<typeof buatTransaksi>[0], 'id' | 'nomor' | 'shift' | 'gelas'> & { gelas: [string, Partial<GelasDraf>?][] }) =>
    t.push(buatTransaksi({ ...o, id: id(n), nomor: n, shift, gelas: o.gelas.map(([menu, u], j) => g(`${id(n)}-g${j}`, menu, u)) }))

  tambah(16, { nama: 'Hendra', kanal: 'ambil', gelas: [['jus-alpukat'], ['jus-jambu']], metode: 'tunai', uang: [50_000], pada: m(22), antrian: 'menunggu' })
  tambah(17, {
    nama: 'Bu Rina', kanal: 'ambil', gelas: [['jus-alpukat'], ['jus-jambu']], metode: 'tunai', uang: [50_000], pada: m(14), antrian: 'siap',
    stamp: { hp: '081200000000', nama: 'Bu Rina', masuk: 2, pakai: false },
  })
  tambah(18, {
    nama: 'Dinda', kanal: 'ambil', metode: 'tunai', uang: [100_000], pada: m(12), antrian: 'diracik',
    gelas: [['jus-mangga', { besar: true, gula: 'sedikit' }], ['jus-alpukat', { es: 'tanpa' }], ['stroberi-pisang', { topping: ['chia'] }], ['jus-jambu', { gula: 'tanpa', es: 'sedikit' }], ['wortel-jeruk', { besar: true }]],
  })
  tambah(19, { nama: 'Bima', kanal: 'ambil', metode: 'qris', pada: m(9), antrian: 'diracik', gelas: [['racik', { buah: ['mangga', 'stroberi'], besar: true }]] })
  tambah(20, { nama: 'Lala', kanal: 'ambil', metode: 'campur', qris: 30_000, uang: [20_000], pada: m(8), antrian: 'siap', gelas: [['mangga-yogurt'], ['alpukat-kopi']] })
  tambah(21, { nama: '', kanal: 'ojolA', nomorAplikasi: '4821', metode: 'aplikasi', pada: m(6), antrian: 'menunggu', gelas: [['jus-mangga'], ['jus-jeruk']] })
  tambah(22, { nama: 'Tono', kanal: 'ambil', metode: 'tunai', uang: [27_000], pada: m(4), antrian: 'menunggu', gelas: [['jus-buah-naga', { gula: 'tanpa' }], ['jus-jambu', { es: 'sedikit' }]] })
  tambah(23, { nama: 'Sari', kanal: 'ambil', metode: 'tunai', uang: [50_000], pada: m(3), antrian: 'menunggu', gelas: [['mangga-yogurt', { gula: 'sedikit' }]] })
  tambah(24, { nama: 'Ayu', kanal: 'ambil', metode: 'qris', pada: m(1), antrian: 'diambil', gelas: [['salad-buah'], ['air-mineral']] })

  // 018: dua gelas pertama sudah selesai diracik
  const t18 = t.find((x) => x.nomor === 18)!
  t18.gelas = t18.gelas.map((x, i) => ({ ...x, selesai: i < 2 }))
  // 016 dibatalkan, uang kembali tunai dari laci
  const t16 = t.find((x) => x.nomor === 16)!
  Object.assign(t16, {
    status: 'dibatalkan',
    antrian: 'diambil',
    batal: { alasan: 'Pembeli batal', pada: m(20) },
    pengembalian: [{ id: `${t16.id}-p`, jenis: 'batal', nominal: 27_000, lewat: 'laci', alasan: 'Pembeli batal', shiftId: shift.id, pada: m(20) }],
  } satisfies Partial<Transaksi>)

  const kas: Kas[] = [
    { id: `demo-k-${tanggal}-1`, shiftId: shift.id, tanggal, jenis: 'masuk', nominal: 50_000, keterangan: 'Tambah receh', pada: m(382) },
    { id: `demo-k-${tanggal}-2`, shiftId: shift.id, tanggal, jenis: 'keluar', nominal: 22_000, keterangan: 'Galon', pada: m(167) },
    { id: `demo-k-${tanggal}-3`, shiftId: shift.id, tanggal, jenis: 'keluar', nominal: 20_000, keterangan: 'Es batu', pada: m(12) },
  ]
  return { shift, transaksi: t, kas }
}

/** Data demo selalu dari katalog bawaan, apa pun isi katalog owner (menu demo tetap ada di transaksi lama). */
export function buatDataDemo(sekarang: number): DataDemo {
  return denganKatalog(KATALOG_BAWAAN, () => buatDataDemoBawaan(sekarang))
}

function buatDataDemoBawaan(sekarang: number): DataDemo {
  const r = mulberry32(20261223)
  const hariIniTanggal = tanggalJakarta(sekarang)
  const shift: Shift[] = []
  const transaksi: Transaksi[] = []
  const kas: Kas[] = []
  for (let d = 14; d >= 1; d--) {
    const h = hariLalu(r, tambahHari(hariIniTanggal, -d), d)
    shift.push(h.shift)
    transaksi.push(...h.transaksi)
    kas.push(...h.kas)
  }
  const h = hariIni(r, sekarang)
  shift.push(h.shift)
  transaksi.push(...h.transaksi)
  kas.push(...h.kas)

  return {
    shift,
    transaksi,
    kas,
    // Tidak ada bahan yang habis, supaya skenario mangga habis bisa dicoba.
    bahanHabis: [],
    stamp: [{ hp: '081200000000', nama: 'Bu Rina', saldo: 9, dibuatPada: sekarang - 30 * HARI_MS }],
    meta: [
      { kunci: 'dibuka', nilai: true },
      { kunci: 'terakhirCadang', nilai: sekarang - 8 * HARI_MS },
    ],
  }
}

/** Ganti semua data dengan data contoh dalam satu transaksi. */
export async function muatDemo(sekarang = Date.now()): Promise<DataDemo> {
  const data = buatDataDemo(sekarang)
  const d = db()
  // Reset data demo: transaksi, shift, kas, stamp, bahan habis kembali ke contoh. Katalog dan akun tidak diubah.
  await d.transaction('rw', TABEL.map((n) => d[n]), async () => {
    const katalog = await d.meta.get('katalog')
    await Promise.all(TABEL.map((n) => d[n].clear()))
    if (katalog) await d.meta.put(katalog)
    await d.shift.bulkAdd(data.shift)
    await d.transaksi.bulkAdd(data.transaksi)
    await d.kas.bulkAdd(data.kas)
    await d.stamp.bulkAdd(data.stamp)
    await d.meta.bulkAdd(data.meta)
  })
  return data
}
