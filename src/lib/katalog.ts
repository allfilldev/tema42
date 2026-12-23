/**
 * Katalog aktif: menu, harga, bahan, kanal, dan aturan usaha (Milestone 2).
 * Disimpan di meta 'katalog' dan bisa diubah owner. File di src/content/ hanya nilai bawaan.
 * Fungsi di sini membaca katalog aktif; tanpa pasangKatalog() yang dipakai adalah bawaan (juga di uji).
 */
import { z } from 'zod'
import { usaha as USAHA_BAWAAN } from '@/content/usaha'
import { BAHAN, CATATAN, KATEGORI, MENU, namaBahan as NAMA_BAHAN, RACIK, TOPPING, UKURAN, warnaBahan as WARNA_BAHAN } from '@/content/menu'
import type { BahanId, KanalId, KategoriId } from './tipe'

export const KATEGORI_TAMBAHAN = 'tambahan'
export const KANAL_AMBIL = 'ambil'

export interface Bahan {
  id: BahanId
  nama: string
  /** warna cairan untuk gelas ilustrasi */
  warna: string
  /** path foto bawaan (/images/bahan/…) */
  foto?: string
  /** foto unggahan owner (tabel foto), dipakai mulai Milestone 3 */
  fotoId?: string
  aktif: boolean
}

export interface Kategori {
  id: KategoriId
  nama: string
  /** awalan nama panjang, misalnya "Jus" untuk "Jus Mangga" */
  awalan?: string
  aktif: boolean
}

export interface Menu {
  slug: string
  nama: string
  kategori: KategoriId
  harga: number
  bahan: BahanId[]
  foto?: string
  fotoId?: string
  aktif: boolean
}

export interface Topping {
  id: string
  nama: string
  harga: number
  /** bahan yang membuat topping ikut habis (Yogurt) */
  bahan?: BahanId
  aktif: boolean
}

export interface Catatan {
  id: string
  nama: string
  aktif: boolean
}

export interface Racik {
  dasar: number
  min: number
  maks: number
  buah: { id: BahanId; harga: number }[]
}

export interface Kanal {
  id: KanalId
  nama: string
  persen: number
  hargaKhusus?: Partial<Record<string, number>>
  aktif: boolean
}

export interface AturanUsaha {
  nama: string
  alamat: string
  modal: { bawaan: number; pilihan: number[] }
  uangCepat: number[]
  pecahan: number[]
  koin: number
  bulatkan: number
  stamp: { target: number }
  batasTungguMenit: number
  kunciOtomatisMenit: number
  ingatkanCadanganHari: number
  chipKas: string[]
  alasanBatal: string[]
}

export interface Katalog {
  versi: 1
  usaha: AturanUsaha
  kanal: Kanal[]
  bahan: Bahan[]
  kategori: Kategori[]
  menu: Menu[]
  ukuranBesar: number
  topping: Topping[]
  catatan: Catatan[]
  racik: Racik
}

/**
 * Katalog bawaan, disusun dari src/content (data contoh PRD 7.1).
 * Kanal ojol bawaan nonaktif dulu (keputusan Alan, 2026-12-23); owner bisa mengaktifkannya di /owner/usaha.
 */
export const KATALOG_BAWAAN: Katalog = Object.freeze({
  versi: 1,
  usaha: {
    nama: USAHA_BAWAAN.nama,
    alamat: USAHA_BAWAAN.alamat,
    modal: { bawaan: USAHA_BAWAAN.modal.bawaan, pilihan: [...USAHA_BAWAAN.modal.pilihan] },
    uangCepat: [...USAHA_BAWAAN.uangCepat],
    pecahan: [...USAHA_BAWAAN.pecahan],
    koin: USAHA_BAWAAN.koin,
    bulatkan: USAHA_BAWAAN.bulatkan,
    stamp: { target: USAHA_BAWAAN.stamp.target },
    batasTungguMenit: USAHA_BAWAAN.batasTungguMenit,
    kunciOtomatisMenit: USAHA_BAWAAN.kunciOtomatisMenit,
    ingatkanCadanganHari: USAHA_BAWAAN.ingatkanCadanganHari,
    chipKas: [...USAHA_BAWAAN.chipKas],
    alasanBatal: [...USAHA_BAWAAN.alasanBatal],
  },
  kanal: USAHA_BAWAAN.kanal.map((k) => ({ id: k.id, nama: k.nama, persen: k.persen, ...('hargaKhusus' in k ? { hargaKhusus: { ...k.hargaKhusus } } : {}), aktif: k.id === KANAL_AMBIL })),
  bahan: BAHAN.map((id) => ({ id, nama: NAMA_BAHAN[id], warna: WARNA_BAHAN[id], foto: `/images/bahan/${id}.webp`, aktif: true })),
  kategori: KATEGORI.map((k) => ({ id: k.id, nama: k.nama, ...(k.id === 'jus' ? { awalan: 'Jus' } : {}), aktif: true })),
  menu: MENU.map((m) => ({ slug: m.slug, nama: m.nama, kategori: m.kategori, harga: m.harga, bahan: [...m.bahan], foto: `/images/menu/${m.slug}.webp`, aktif: true })),
  ukuranBesar: UKURAN.besar,
  topping: TOPPING.map((t) => ({ id: t.id, nama: t.nama, harga: t.harga, ...(t.bahan ? { bahan: t.bahan } : {}), aktif: true })),
  catatan: CATATAN.map((c) => ({ id: c.id, nama: c.nama, aktif: true })),
  racik: { dasar: RACIK.dasar, min: RACIK.min, maks: RACIK.maks, buah: RACIK.buah.map((b) => ({ ...b })) },
} satisfies Katalog) as Katalog

// ---- skema (validasi saat menyimpan dan memulihkan) ----

const zRp = z.number().int().nonnegative()
const zId = z.string().min(1).max(64)
const zNama = z.string().trim().min(1).max(40)

export const zKatalog = z
  .object({
    versi: z.literal(1),
    usaha: z.object({
      nama: zNama,
      alamat: z.string().max(80),
      modal: z.object({ bawaan: zRp, pilihan: z.array(zRp).min(1).max(4) }),
      uangCepat: z.array(zRp.positive()).max(6),
      pecahan: z.array(zRp.positive()).min(1),
      koin: zRp.positive(),
      bulatkan: z.number().int().positive(),
      stamp: z.object({ target: z.number().int().min(1).max(20) }),
      batasTungguMenit: z.number().int().min(1).max(120),
      kunciOtomatisMenit: z.number().int().min(1).max(120),
      ingatkanCadanganHari: z.number().int().min(1).max(90),
      chipKas: z.array(zNama).max(8),
      alasanBatal: z.array(zNama).min(1).max(8),
    }),
    kanal: z.array(z.object({ id: zId, nama: zNama, persen: z.number().int().min(0).max(100), hargaKhusus: z.record(z.string(), zRp.optional()).optional(), aktif: z.boolean() })).min(1),
    bahan: z.array(z.object({ id: zId, nama: zNama, warna: z.string().regex(/^#[0-9a-fA-F]{6}$/), foto: z.string().optional(), fotoId: z.string().optional(), aktif: z.boolean() })),
    kategori: z.array(z.object({ id: zId, nama: zNama, awalan: z.string().max(16).optional(), aktif: z.boolean() })).min(1),
    menu: z.array(z.object({ slug: zId, nama: zNama, kategori: zId, harga: zRp, bahan: z.array(zId), foto: z.string().optional(), fotoId: z.string().optional(), aktif: z.boolean() })),
    ukuranBesar: zRp,
    topping: z.array(z.object({ id: zId, nama: zNama, harga: zRp, bahan: zId.optional(), aktif: z.boolean() })),
    catatan: z.array(z.object({ id: zId, nama: zNama, aktif: z.boolean() })),
    racik: z.object({ dasar: zRp, min: z.number().int().min(1).max(5), maks: z.number().int().min(1).max(5), buah: z.array(z.object({ id: zId, harga: zRp })) }),
  })
  .superRefine((k, ctx) => {
    const unik = (xs: string[], jalur: string) => {
      const dup = xs.find((x, i) => xs.indexOf(x) !== i)
      if (dup) ctx.addIssue({ code: 'custom', path: [jalur], message: `Id ganda di ${jalur}: ${dup}` })
    }
    unik(k.menu.map((m) => m.slug), 'menu')
    unik(k.bahan.map((b) => b.id), 'bahan')
    unik(k.kategori.map((x) => x.id), 'kategori')
    unik(k.kanal.map((x) => x.id), 'kanal')
    unik(k.topping.map((x) => x.id), 'topping')
    if (!k.kanal.some((x) => x.id === KANAL_AMBIL)) ctx.addIssue({ code: 'custom', path: ['kanal'], message: 'Kanal Ambil wajib ada.' })
    if (k.racik.min > k.racik.maks) ctx.addIssue({ code: 'custom', path: ['racik'], message: 'Minimal buah racik lebih besar dari maksimal.' })
    const kategori = new Set(k.kategori.map((x) => x.id))
    const bahan = new Set(k.bahan.map((b) => b.id))
    k.menu.forEach((m, i) => {
      if (!kategori.has(m.kategori)) ctx.addIssue({ code: 'custom', path: ['menu', i, 'kategori'], message: `Kategori ${m.kategori} tidak ada.` })
      for (const b of m.bahan) if (!bahan.has(b)) ctx.addIssue({ code: 'custom', path: ['menu', i, 'bahan'], message: `Bahan ${b} tidak ada.` })
    })
    k.racik.buah.forEach((b, i) => {
      if (!bahan.has(b.id)) ctx.addIssue({ code: 'custom', path: ['racik', 'buah', i], message: `Bahan ${b.id} tidak ada.` })
    })
  })

/** Baca katalog dari penyimpanan; rusak atau kosong = bawaan. */
export function bacaKatalog(nilai: unknown): Katalog {
  if (nilai === undefined || nilai === null) return KATALOG_BAWAAN
  const h = zKatalog.safeParse(nilai)
  return h.success ? (h.data as Katalog) : KATALOG_BAWAAN
}

// ---- katalog aktif ----

interface Indeks {
  menu: Map<string, Menu>
  bahan: Map<string, Bahan>
  kategori: Map<string, Kategori>
  kanal: Map<string, Kanal>
  topping: Map<string, Topping>
  catatan: Map<string, Catatan>
}

let aktif: Katalog = KATALOG_BAWAAN
const cacheIndeks = new WeakMap<Katalog, Indeks>()

function indeks(k: Katalog = aktif): Indeks {
  let x = cacheIndeks.get(k)
  if (!x) {
    x = {
      menu: new Map(k.menu.map((m) => [m.slug, m])),
      bahan: new Map(k.bahan.map((b) => [b.id, b])),
      kategori: new Map(k.kategori.map((c) => [c.id, c])),
      kanal: new Map(k.kanal.map((c) => [c.id, c])),
      topping: new Map(k.topping.map((t) => [t.id, t])),
      catatan: new Map(k.catatan.map((c) => [c.id, c])),
    }
    cacheIndeks.set(k, x)
  }
  return x
}

export const katalog = (): Katalog => aktif

/** Ganti katalog aktif. Dipanggil KatalogProvider saat meta 'katalog' berubah, dan oleh uji. */
export function pasangKatalog(k: Katalog) {
  aktif = k
}

/** Jalankan `fn` dengan katalog tertentu (sinkron), misalnya data demo yang selalu memakai katalog bawaan. */
export function denganKatalog<T>(k: Katalog, fn: () => T): T {
  const lama = aktif
  aktif = k
  try {
    return fn()
  } finally {
    aktif = lama
  }
}

export const usaha = () => aktif.usaha

// ---- menu dan kategori ----

/** Menu menurut slug, termasuk yang nonaktif (untuk keranjang dan transaksi lama). */
export const cariMenu = (slug: string): Menu | undefined => indeks().menu.get(slug)

/** Menu aktif, urut sesuai katalog. */
export const daftarMenu = (): Menu[] => aktif.menu.filter((m) => m.aktif && indeks().kategori.get(m.kategori)?.aktif !== false)

export const daftarKategori = (): Kategori[] => aktif.kategori.filter((k) => k.aktif)

export const cariKategori = (id: string): Kategori | undefined => indeks().kategori.get(id)

/** Nama panjang untuk keranjang, antrian, stiker, struk: awalan kategori + nama ("Jus Mangga"). */
export function namaPanjang(m: Pick<Menu, 'nama' | 'kategori'>): string {
  const awalan = indeks().kategori.get(m.kategori)?.awalan
  return awalan ? `${awalan} ${m.nama}` : m.nama
}

/** Foto menu: unggahan owner (Milestone 3) atau foto bawaan. undefined = pakai ilustrasi gelas. */
export const fotoMenu = (m: Pick<Menu, 'foto' | 'fotoId'> | undefined): string | undefined => m?.foto

// ---- bahan ----

/** Bahan aktif, urut sesuai katalog. */
export const daftarBahan = (): Bahan[] => aktif.bahan.filter((b) => b.aktif)

export const cariBahan = (id: string): Bahan | undefined => indeks().bahan.get(id)

/** Nama tampil bahan; id dipakai bila bahan sudah tidak ada di katalog. */
export const namaBahan = (id: string): string => indeks().bahan.get(id)?.nama ?? id.charAt(0).toUpperCase() + id.slice(1)

const WARNA_CADANGAN = '#C9D2D7'
export const warnaBahan = (id: string): string => indeks().bahan.get(id)?.warna ?? WARNA_CADANGAN

export const fotoBahan = (id: string): string | undefined => indeks().bahan.get(id)?.foto

// ---- pilihan gelas ----

export const ukuranBesar = () => aktif.ukuranBesar

export const daftarTopping = (): Topping[] => aktif.topping.filter((t) => t.aktif)

export const cariTopping = (id: string): Topping | undefined => indeks().topping.get(id)

export const daftarCatatan = (): Catatan[] => aktif.catatan.filter((c) => c.aktif)

export const cariCatatan = (id: string): Catatan | undefined => indeks().catatan.get(id)

/** Aturan Racik sendiri; buah yang bahannya nonaktif tidak ditawarkan. */
/** "Pilih 2 atau 3 buah" sesuai aturan Racik di katalog. */
export function teksPilihBuah(): string {
  const { min, maks } = aktif.racik
  return min === maks ? `Pilih ${min} buah` : maks === min + 1 ? `Pilih ${min} atau ${maks} buah` : `Pilih ${min} sampai ${maks} buah`
}

export const racik = (): Racik => ({ ...aktif.racik, buah: aktif.racik.buah.filter((b) => indeks().bahan.get(b.id)?.aktif !== false) })

// ---- kanal ----

/** Kanal aktif. Ambil selalu ada dan selalu pertama. */
export const daftarKanal = (): Kanal[] => {
  const ks = aktif.kanal.filter((k) => k.aktif || k.id === KANAL_AMBIL)
  return [...ks.filter((k) => k.id === KANAL_AMBIL), ...ks.filter((k) => k.id !== KANAL_AMBIL)]
}

/** Kanal menurut id, termasuk yang nonaktif (transaksi lama); tidak dikenal = Ambil. */
export const cariKanal = (id: string): Kanal => indeks().kanal.get(id) ?? indeks().kanal.get(KANAL_AMBIL) ?? aktif.kanal[0]
