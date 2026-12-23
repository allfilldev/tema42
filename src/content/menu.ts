/** Menu, bahan, dan pilihan gelas. Urutan array = urutan ubin (PRD 7.1). */

export const BAHAN = [
  'alpukat', 'mangga', 'jambu', 'jeruk', 'semangka', 'naga', 'nanas', 'jahe', 'apel', 'melon',
  'sirsak', 'stroberi', 'pisang', 'yogurt', 'kopi', 'cokelat', 'wortel', 'tomat', 'seledri', 'bayam',
] as const
export type BahanId = (typeof BAHAN)[number]

/** Nama tampil bahan (NB di canvas). */
export const namaBahan: Record<BahanId, string> = {
  alpukat: 'Alpukat', mangga: 'Mangga', jambu: 'Jambu', jeruk: 'Jeruk', semangka: 'Semangka',
  naga: 'Buah naga', nanas: 'Nanas', jahe: 'Jahe', apel: 'Apel', melon: 'Melon', sirsak: 'Sirsak',
  stroberi: 'Stroberi', pisang: 'Pisang', yogurt: 'Yogurt', kopi: 'Kopi', cokelat: 'Cokelat',
  wortel: 'Wortel', tomat: 'Tomat', seledri: 'Seledri', bayam: 'Bayam',
}

/** Warna cairan per bahan (W di canvas). Hanya untuk gelas ilustrasi. */
export const warnaBahan: Record<BahanId, string> = {
  alpukat: '#A3BF4B', mangga: '#FFA91F', jambu: '#F4858E', jeruk: '#FF8A1E', semangka: '#EF4B5C',
  naga: '#C93A8B', nanas: '#F6CF3C', jahe: '#D9A648', apel: '#B7D56A', melon: '#BFE08A',
  sirsak: '#EFEFE2', stroberi: '#E8455F', pisang: '#F5DF8E', yogurt: '#FBFBF7', kopi: '#7B4B2A',
  cokelat: '#5F3822', wortel: '#F0781E', tomat: '#DC3E2F', seledri: '#7DB553', bayam: '#3F8F45',
}

export const fotoBahan = (b: BahanId) => `/images/bahan/${b}.webp`

export type KategoriId = 'jus' | 'campur' | 'smoothie' | 'sayur' | 'tambahan'
export const KATEGORI: readonly { id: KategoriId; nama: string }[] = [
  { id: 'jus', nama: 'Jus Buah' },
  { id: 'campur', nama: 'Campur' },
  { id: 'smoothie', nama: 'Smoothie' },
  { id: 'sayur', nama: 'Sayur' },
  { id: 'tambahan', nama: 'Tambahan' },
]

export interface Menu {
  slug: string
  nama: string
  kategori: KategoriId
  harga: number
  bahan: BahanId[]
}

const m = (slug: string, nama: string, kategori: KategoriId, ribu: number, bahan: BahanId[] = []): Menu => ({
  slug, nama, kategori, harga: ribu * 1000, bahan,
})

export const MENU: readonly Menu[] = [
  m('jus-alpukat', 'Alpukat', 'jus', 15, ['alpukat']),
  m('jus-mangga', 'Mangga', 'jus', 14, ['mangga']),
  m('jus-jambu', 'Jambu', 'jus', 12, ['jambu']),
  m('jus-jeruk', 'Jeruk', 'jus', 12, ['jeruk']),
  m('jus-semangka', 'Semangka', 'jus', 10, ['semangka']),
  m('jus-buah-naga', 'Buah Naga', 'jus', 15, ['naga']),
  m('nanas-jahe', 'Nanas Jahe', 'campur', 14, ['nanas', 'jahe']),
  m('apel-nanas', 'Apel Nanas', 'campur', 14, ['apel', 'nanas']),
  m('mangga-nanas', 'Mangga Nanas', 'campur', 16, ['mangga', 'nanas']),
  m('melon-semangka', 'Melon Semangka', 'campur', 13, ['melon', 'semangka']),
  m('sirsak-mangga', 'Sirsak Mangga', 'campur', 16, ['sirsak', 'mangga']),
  m('jambu-stroberi', 'Jambu Stroberi', 'campur', 17, ['jambu', 'stroberi']),
  m('stroberi-pisang', 'Stroberi Pisang', 'smoothie', 20, ['stroberi', 'pisang', 'yogurt']),
  m('mangga-yogurt', 'Mangga Yogurt', 'smoothie', 22, ['mangga', 'yogurt']),
  m('buah-naga-pisang', 'Buah Naga Pisang', 'smoothie', 21, ['naga', 'pisang', 'yogurt']),
  m('alpukat-kopi', 'Alpukat Kopi', 'smoothie', 23, ['alpukat', 'kopi', 'yogurt']),
  m('pisang-cokelat', 'Pisang Cokelat', 'smoothie', 20, ['pisang', 'cokelat', 'yogurt']),
  m('mangga-stroberi', 'Mangga Stroberi', 'smoothie', 23, ['mangga', 'stroberi', 'yogurt']),
  m('wortel-jeruk', 'Wortel Jeruk', 'sayur', 14, ['wortel', 'jeruk']),
  m('tomat-wortel', 'Tomat Wortel', 'sayur', 13, ['tomat', 'wortel']),
  m('apel-seledri', 'Apel Seledri', 'sayur', 15, ['apel', 'seledri']),
  m('bayam-nanas', 'Bayam Nanas', 'sayur', 16, ['bayam', 'nanas']),
  m('salad-buah', 'Salad Buah', 'tambahan', 18),
  m('buah-potong', 'Buah Potong', 'tambahan', 10),
  m('kelapa-muda', 'Kelapa Muda', 'tambahan', 12),
  m('air-mineral', 'Air Mineral', 'tambahan', 4),
]

export const menuBySlug = new Map(MENU.map((x) => [x.slug, x]))
export const fotoMenu = (slug: string) => `/images/menu/${slug}.webp`

/** Nama panjang untuk keranjang, antrian, stiker, struk. Ubin cukup `menu.nama`. */
export const namaPanjang = (x: Menu) => (x.kategori === 'jus' ? `Jus ${x.nama}` : x.nama)

export const UKURAN = { besar: 5_000 } as const

export const TINGKAT = ['normal', 'sedikit', 'tanpa'] as const
export type Tingkat = (typeof TINGKAT)[number]

export interface Topping {
  id: string
  nama: string
  harga: number
  bahan?: BahanId
}
export const TOPPING: readonly Topping[] = [
  { id: 'chia', nama: 'Chia', harga: 3_000 },
  { id: 'nata', nama: 'Nata', harga: 3_000 },
  { id: 'yogurt', nama: 'Yogurt', harga: 5_000, bahan: 'yogurt' },
  { id: 'selasih', nama: 'Selasih', harga: 2_000 },
  { id: 'madu', nama: 'Madu', harga: 3_000 },
]

export const CATATAN = [
  { id: 'es-dipisah', nama: 'Es dipisah' },
  { id: 'tanpa-sedotan', nama: 'Tanpa sedotan' },
] as const

/** Racik sendiri: dasar + harga tiap buah, pilih 2 atau 3 (PRD 5.4). */
export const RACIK = {
  dasar: 8_000,
  min: 2,
  maks: 3,
  buah: [
    { id: 'pisang', harga: 3_000 },
    { id: 'jeruk', harga: 4_000 },
    { id: 'nanas', harga: 4_000 },
    { id: 'semangka', harga: 4_000 },
    { id: 'mangga', harga: 5_000 },
    { id: 'jambu', harga: 5_000 },
    { id: 'naga', harga: 6_000 },
    { id: 'alpukat', harga: 6_000 },
    { id: 'apel', harga: 6_000 },
    { id: 'stroberi', harga: 7_000 },
  ] as readonly { id: BahanId; harga: number }[],
} as const
