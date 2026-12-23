/** Simpan katalog (menu, harga, bahan, kanal, aturan usaha) ke meta 'katalog' dengan aturan integritas (Milestone 3). */
import { db } from '../db'
import { bacaKatalog, KATEGORI_TAMBAHAN, zKatalog, type Katalog } from '../katalog'
import { angka } from '../format'
import type { Transaksi } from '../tipe'
import { AksiGagal } from './umum'

/** Id yang pernah dipakai transaksi: tidak boleh dihapus, hanya dinonaktifkan. */
export interface Pemakaian {
  menu: Set<string>
  bahan: Set<string>
  topping: Set<string>
  catatan: Set<string>
}

export function hitungPemakaian(transaksi: readonly Pick<Transaksi, 'gelas'>[]): Pemakaian {
  const p: Pemakaian = { menu: new Set(), bahan: new Set(), topping: new Set(), catatan: new Set() }
  for (const t of transaksi)
    for (const g of t.gelas) {
      p.menu.add(g.menu)
      for (const b of g.bahan) p.bahan.add(b)
      for (const b of g.buah ?? []) p.bahan.add(b)
      for (const x of g.topping) p.topping.add(x)
      for (const x of g.catatan) p.catatan.add(x)
    }
  return p
}

export async function bacaPemakaian(): Promise<Pemakaian> {
  return hitungPemakaian(await db().transaksi.toArray())
}

/** Aturan yang tidak bisa dicek zod karena butuh katalog lama dan pemakaian di transaksi. */
export function cekIntegritas(lama: Katalog, baru: Katalog, pakai: Pemakaian): void {
  const hilang = <T,>(xs: readonly T[], ys: readonly T[], id: (x: T) => string) => xs.filter((x) => !ys.some((y) => id(y) === id(x)))

  for (const m of hilang(lama.menu, baru.menu, (x) => x.slug))
    if (pakai.menu.has(m.slug)) throw new AksiGagal(`Menu ${m.nama} sudah pernah dijual. Nonaktifkan saja, jangan dihapus.`)
  for (const b of hilang(lama.bahan, baru.bahan, (x) => x.id))
    if (pakai.bahan.has(b.id)) throw new AksiGagal(`Bahan ${b.nama} sudah pernah dipakai. Nonaktifkan saja, jangan dihapus.`)
  for (const t of hilang(lama.topping, baru.topping, (x) => x.id))
    if (pakai.topping.has(t.id)) throw new AksiGagal(`Topping ${t.nama} sudah pernah dipakai. Nonaktifkan saja, jangan dihapus.`)
  for (const c of hilang(lama.catatan, baru.catatan, (x) => x.id))
    if (pakai.catatan.has(c.id)) throw new AksiGagal(`Catatan ${c.nama} sudah pernah dipakai. Nonaktifkan saja, jangan dihapus.`)

  if (!baru.kategori.some((k) => k.id === KATEGORI_TAMBAHAN)) throw new AksiGagal('Kategori Tambahan wajib ada.')

  // Bahan nonaktif tidak boleh dipakai menu aktif atau topping aktif.
  const nonaktif = new Set(baru.bahan.filter((b) => !b.aktif).map((b) => b.id))
  for (const b of baru.bahan.filter((x) => !x.aktif)) {
    const menu = baru.menu.filter((m) => m.aktif && m.bahan.includes(b.id)).map((m) => m.nama)
    if (menu.length) throw new AksiGagal(`Bahan ${b.nama} masih dipakai menu aktif: ${menu.join(', ')}.`)
  }
  for (const t of baru.topping) if (t.aktif && t.bahan && nonaktif.has(t.bahan)) throw new AksiGagal(`Topping ${t.nama} memakai bahan yang nonaktif.`)

  // Harga kelipatan pembulatan usaha (500).
  const bulat = baru.usaha.bulatkan
  const cek = (nama: string, n: number) => {
    if (n % bulat !== 0) throw new AksiGagal(`Harga ${nama} harus kelipatan ${angka(bulat)}.`)
  }
  for (const m of baru.menu) cek(m.nama, m.harga)
  for (const t of baru.topping) cek(`topping ${t.nama}`, t.harga)
  cek('ukuran Besar', baru.ukuranBesar)
  cek('dasar Racik sendiri', baru.racik.dasar)
  for (const b of baru.racik.buah) cek(`buah racik ${baru.bahan.find((x) => x.id === b.id)?.nama ?? b.id}`, b.harga)
  if (baru.racik.buah.length < baru.racik.maks) throw new AksiGagal(`Racik sendiri butuh minimal ${baru.racik.maks} buah.`)
}

function pesanZod(k: Katalog): AksiGagal | null {
  const h = zKatalog.safeParse(k)
  if (h.success) return null
  const isu = h.error.issues[0]
  if (isu?.code === 'custom') return new AksiGagal(isu.message)
  const jalur = isu?.path ?? []
  if (jalur[0] === 'menu' && typeof jalur[1] === 'number') return new AksiGagal(`Isian menu ${k.menu[jalur[1]]?.nama || 'baru'} belum lengkap.`)
  return new AksiGagal(`Isian ${jalur.filter((x) => typeof x === 'string').join(' ') || 'katalog'} belum benar.`)
}

/**
 * Validasi lalu simpan. Foto yang tidak dipakai katalog baru ikut dihapus.
 * Semua tab memuat ulang katalognya lewat KatalogProvider (Dexie liveQuery).
 */
export async function simpanKatalog(k: Katalog): Promise<Katalog> {
  const galat = pesanZod(k)
  if (galat) throw galat
  const d = db()
  await d.transaction('rw', [d.meta, d.transaksi, d.foto], async () => {
    const lama = bacaKatalog((await d.meta.get('katalog'))?.nilai)
    cekIntegritas(lama, k, hitungPemakaian(await d.transaksi.toArray()))
    await d.meta.put({ kunci: 'katalog', nilai: k })
    const dipakai = new Set([...k.menu, ...k.bahan].map((x) => x.fotoId).filter(Boolean))
    const buang = (await d.foto.toCollection().primaryKeys()).filter((id) => !dipakai.has(id))
    if (buang.length) await d.foto.bulkDelete(buang)
  })
  return k
}

/** Kembali ke menu dan aturan bawaan. Foto unggahan ikut dihapus. */
export async function kembalikanKatalogBawaan(): Promise<void> {
  const d = db()
  await d.transaction('rw', [d.meta, d.foto], async () => {
    await d.meta.delete('katalog')
    await d.foto.clear()
  })
}

/** Id baru dari nama: huruf kecil dan tanda hubung, unik di antara `ada`. */
export function idDariNama(nama: string, ada: readonly string[], awalan = ''): string {
  const dasar =
    awalan +
    (nama
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'baru')
  let id = dasar
  for (let i = 2; ada.includes(id) || id === 'racik'; i++) id = `${dasar}-${i}`
  return id
}
