/**
 * File cadangan JSON (PRD 7.4): unduh, validasi, ringkasan, pulihkan dalam satu transaksi.
 * Versi 2 (Milestone 4) ikut menyimpan akun, katalog (di meta), dan foto unggahan. Versi 1 tetap bisa dipulihkan.
 */
import { z } from 'zod'
import { db, TABEL, VERSI_DATA } from './db'
import { tanggalJakarta } from './waktu'
import { bacaKatalog } from './katalog'
import type { Akun, BahanHabis, KartuStamp, Kas, Meta, Shift, Transaksi } from './tipe'

const zInt = z.number().int()
const zTanggal = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
const zTingkat = z.enum(['tanpa', 'sedikit', 'normal'])

const zGelas = z.object({
  id: z.string(),
  menu: z.string(),
  buah: z.array(z.string()).optional(),
  besar: z.boolean(),
  gula: zTingkat,
  es: zTingkat,
  topping: z.array(z.string()),
  catatan: z.array(z.string()),
  gratis: z.boolean(),
  nama: z.string(),
  bahan: z.array(z.string()),
  tambahan: z.boolean(),
  dasar: zInt,
  harga: zInt,
  dibayar: zInt,
  selesai: z.boolean(),
  digantiOleh: z.string().optional(),
  menggantikan: z.string().optional(),
})

const zPengembalian = z.object({
  id: z.string(),
  jenis: z.enum(['ganti', 'batal']),
  nominal: zInt,
  lewat: z.enum(['laci', 'transfer', 'belum', 'aplikasi']),
  alasan: z.string(),
  shiftId: z.string(),
  pada: z.number(),
})

const zTransaksi = z.object({
  id: z.string(),
  nomor: zInt,
  tanggal: zTanggal,
  shiftId: z.string(),
  kasir: z.string(),
  nama: z.string(),
  kanal: z.string(),
  nomorAplikasi: z.string().optional(),
  gelas: z.array(zGelas),
  total: zInt,
  bayar: z.object({
    metode: z.enum(['tunai', 'qris', 'campur', 'aplikasi']),
    tunai: zInt,
    qris: zInt,
    aplikasi: zInt,
    uang: z.array(zInt),
    kembalian: zInt,
  }),
  pengembalian: z.array(zPengembalian),
  stamp: z.object({ hp: z.string(), nama: z.string(), masuk: zInt, pakai: z.boolean() }).optional(),
  status: z.enum(['lunas', 'dibatalkan']),
  batal: z.object({ alasan: z.string(), catatan: z.string().optional(), pada: z.number() }).optional(),
  antrian: z.enum(['menunggu', 'diracik', 'siap', 'diambil']),
  dibayarPada: z.number(),
  diracikPada: z.number().optional(),
  dipanggilPada: z.number().optional(),
  diambilPada: z.number().optional(),
})

const zShift = z.object({
  id: z.string(),
  tanggal: zTanggal,
  urutan: zInt,
  kasir: z.string(),
  modalAwal: zInt,
  dibukaPada: z.number(),
  ditutupPada: z.number().optional(),
  pecahan: z.record(z.string(), zInt).optional(),
  dihitung: zInt.optional(),
  seharusnya: zInt.optional(),
  selisih: zInt.optional(),
  catatan: z.string().optional(),
})

const zKas = z.object({
  id: z.string(),
  shiftId: z.string(),
  tanggal: zTanggal,
  jenis: z.enum(['masuk', 'keluar']),
  nominal: zInt,
  keterangan: z.string(),
  pada: z.number(),
  batal: z.object({ alasan: z.string(), pada: z.number() }).optional(),
})

const zStamp = z.object({ hp: z.string(), nama: z.string(), saldo: zInt, dibuatPada: z.number() })
const zBahanHabis = z.object({ bahan: z.string(), sejak: z.number() })
const zMeta = z.object({ kunci: z.string(), nilai: z.unknown() })

const zAkun = z.object({ id: z.string(), nama: z.string().min(1), role: z.enum(['kasir', 'owner']), pinHash: z.string().regex(/^[0-9a-f]{64}$/), garam: z.string(), aktif: z.boolean(), dibuatPada: z.number() })
const zFoto = z.object({ id: z.string(), data: z.string().startsWith('data:image/'), tipe: z.string(), dibuatPada: z.number() })

const zData = z.object({
  shift: z.array(zShift),
  transaksi: z.array(zTransaksi),
  kas: z.array(zKas),
  stamp: z.array(zStamp),
  bahanHabis: z.array(zBahanHabis),
  meta: z.array(zMeta),
  // versi 2
  akun: z.array(zAkun).optional(),
  foto: z.array(zFoto).optional(),
})

/** Foto di file cadangan: data URL base64. */
export interface FotoCadangan {
  id: string
  data: string
  tipe: string
  dibuatPada: number
}

export interface FileCadangan {
  aplikasi: 'braga-juice'
  versi: number
  dibuat: string
  data: {
    shift: Shift[]
    transaksi: Transaksi[]
    kas: Kas[]
    stamp: KartuStamp[]
    bahanHabis: BahanHabis[]
    meta: Meta[]
    /** versi 2; tidak ada di versi 1 */
    akun?: Akun[]
    foto?: FotoCadangan[]
  }
}

async function keDataUrl(b: Blob): Promise<string> {
  const buf = new Uint8Array(await b.arrayBuffer())
  let s = ''
  for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000))
  return `data:${b.type || 'image/webp'};base64,${btoa(s)}`
}

function dariDataUrl(url: string): Blob {
  const [kepala, isi = ''] = url.split(',')
  const tipe = /^data:([^;]+)/.exec(kepala)?.[1] ?? 'image/webp'
  const bin = atob(isi)
  const arr = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i)
  return new Blob([arr], { type: tipe })
}

/** Tabel yang ikut cadangan dan pulihkan. */
const TABEL_CADANGAN = [...TABEL, 'akun', 'foto'] as const

/** Meta yang hanya berlaku di perangkat ini dan tidak ikut dicadangkan/dipulihkan. */
const META_LOKAL = new Set(['draft', '__uji'])

/** "2026-12-23T21:05:00+07:00" */
function isoJakarta(epoch: number) {
  const d = new Date(epoch + 7 * 3_600_000).toISOString().slice(0, 19)
  return `${d}+07:00`
}

export async function buatCadangan(sekarang = Date.now()): Promise<FileCadangan> {
  const d = db()
  const [shift, transaksi, kas, stamp, bahanHabis, meta, akun, foto] = await d.transaction('r', TABEL_CADANGAN.map((n) => d[n]), () =>
    Promise.all([d.shift.toArray(), d.transaksi.toArray(), d.kas.toArray(), d.stamp.toArray(), d.bahanHabis.toArray(), d.meta.toArray(), d.akun.toArray(), d.foto.toArray()]),
  )
  const fotoFile = await Promise.all(foto.map(async (f) => ({ id: f.id, data: await keDataUrl(f.blob), tipe: f.tipe, dibuatPada: f.dibuatPada })))
  return {
    aplikasi: 'braga-juice',
    versi: VERSI_DATA,
    dibuat: isoJakarta(sekarang),
    data: {
      shift,
      transaksi,
      kas,
      stamp,
      bahanHabis,
      // Waktu cadangan di dalam file = waktu file ini dibuat, supaya setelah dipulihkan pengingatnya benar.
      meta: [...meta.filter((m) => !META_LOKAL.has(m.kunci) && m.kunci !== 'terakhirCadang'), { kunci: 'terakhirCadang', nilai: sekarang }],
      akun,
      foto: fotoFile,
    },
  }
}

export const namaFileCadangan = (sekarang = Date.now()) => `braga-juice-cadangan-${tanggalJakarta(sekarang)}.json`

export class CadanganTidakValid extends Error {
  constructor(pesan: string) {
    super(pesan)
    this.name = 'AksiGagal'
  }
}

/** Baca dan validasi isi file. Pesan galat ditulis untuk kasir. */
export function bacaCadangan(teks: string): FileCadangan {
  let json: unknown
  try {
    json = JSON.parse(teks)
  } catch {
    throw new CadanganTidakValid('File ini bukan file cadangan Braga Juice. Pilih file .json yang diunduh dari halaman Data di panel owner.')
  }
  const kepala = z.object({ aplikasi: z.unknown(), versi: z.unknown() }).safeParse(json)
  if (!kepala.success || kepala.data.aplikasi !== 'braga-juice') throw new CadanganTidakValid('File ini bukan cadangan Braga Juice. Pilih file braga-juice-cadangan-….json.')
  const versi = kepala.data.versi
  if (typeof versi !== 'number' || !Number.isInteger(versi)) throw new CadanganTidakValid('Versi file cadangan tidak dikenali.')
  if (versi > VERSI_DATA) throw new CadanganTidakValid(`File ini dibuat oleh versi Braga Juice yang lebih baru (versi ${versi}). Perbarui aplikasi dulu.`)
  const hasil = z.object({ aplikasi: z.literal('braga-juice'), versi: zInt, dibuat: z.string(), data: zData }).safeParse(json)
  if (hasil.success && hasil.data.data.akun?.length && !hasil.data.data.akun.some((a) => a.aktif && a.role === 'owner'))
    throw new CadanganTidakValid('File cadangan ini tidak punya akun owner aktif. Data di perangkat ini tidak diubah.')
  if (!hasil.success) {
    const [, tabel, baris] = hasil.error.issues[0]?.path ?? []
    const letak = typeof tabel === 'string' ? `bagian ${tabel}${typeof baris === 'number' ? `, baris ke-${baris + 1}` : ''}` : 'kepala file'
    throw new CadanganTidakValid(`Isi file cadangan rusak di ${letak}. Data di perangkat ini tidak diubah.`)
  }
  return hasil.data as FileCadangan
}

export interface RingkasanCadangan {
  dibuat: string
  transaksi: number
  shift: number
  kas: number
  stamp: number
  /** undefined untuk file versi 1 (akun di perangkat ini dipertahankan) */
  akun?: number
  menu: number
  foto: number
  dari?: string
  sampai?: string
}

export function ringkasCadangan(f: FileCadangan): RingkasanCadangan {
  const tgl = f.data.shift.map((s) => s.tanggal).sort()
  return {
    dibuat: f.dibuat,
    transaksi: f.data.transaksi.length,
    shift: f.data.shift.length,
    kas: f.data.kas.length,
    stamp: f.data.stamp.length,
    akun: f.data.akun?.length || undefined,
    menu: bacaKatalog(f.data.meta.find((m) => m.kunci === 'katalog')?.nilai).menu.filter((m) => m.aktif).length,
    foto: f.data.foto?.length ?? 0,
    dari: tgl[0],
    sampai: tgl[tgl.length - 1],
  }
}

/**
 * Ganti semua data di perangkat ini dalam satu transaksi Dexie. Draft keranjang ikut dikosongkan.
 * File versi 1 tidak punya akun: akun di perangkat ini dipertahankan. Katalog ikut file (versi 1 = bawaan).
 */
export async function pulihkan(f: FileCadangan): Promise<void> {
  const d = db()
  const foto = (f.data.foto ?? []).map((x) => ({ id: x.id, blob: dariDataUrl(x.data), tipe: x.tipe, dibuatPada: x.dibuatPada }))
  await d.transaction('rw', TABEL_CADANGAN.map((n) => d[n]), async () => {
    const dibuka = await d.meta.get('dibuka')
    await Promise.all(TABEL.map((n) => d[n].clear()))
    await d.foto.clear()
    await d.foto.bulkAdd(foto)
    // Daftar akun kosong diperlakukan seperti file versi 1: akun di perangkat ini dipertahankan.
    if (f.data.akun?.length) {
      await d.akun.clear()
      await d.akun.bulkAdd(f.data.akun)
    }
    await d.shift.bulkAdd(f.data.shift)
    await d.transaksi.bulkAdd(f.data.transaksi)
    await d.kas.bulkAdd(f.data.kas)
    await d.stamp.bulkAdd(f.data.stamp)
    await d.bahanHabis.bulkAdd(f.data.bahanHabis)
    await d.meta.bulkAdd(f.data.meta.filter((m) => !META_LOKAL.has(m.kunci)))
    if (dibuka && !(await d.meta.get('dibuka'))) await d.meta.put(dibuka)
  })
}

/** Catat waktu cadangan terakhir (pengingat 7 hari). */
export async function tandaiDicadangkan(sekarang = Date.now()) {
  await db().meta.put({ kunci: 'terakhirCadang', nilai: sekarang })
}
