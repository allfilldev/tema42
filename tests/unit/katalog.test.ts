/** Katalog dinamis (Milestone 2): harga dan aturan dibaca dari katalog aktif. */
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { buatDb, db, gantiDb } from '@/lib/db'
import { bacaKatalog, cariMenu, daftarKanal, daftarMenu, KATALOG_BAWAAN, katalog, namaBahan, namaPanjang, pasangKatalog, usaha, zKatalog, type Katalog } from '@/lib/katalog'
import { harga, kanalById, total } from '@/lib/harga'
import { judulGelas, lengkapiGelas } from '@/lib/gelas'
import { dampak, masalahGelas, menuTersedia } from '@/lib/bahan'
import { buatLaporan } from '@/lib/laporan'
import { buatDataDemo } from '@/lib/demo'
import { bacaMeta, bukaShift, cekIntegritas, hitungPemakaian, idDariNama, kembalikanKatalogBawaan, selesaikanPesanan, simpanKatalog } from '@/lib/aksi'
import { bisaGratis } from '@/lib/stamp'
import { draf, gelas, transaksi } from './bantu'

const salin = (k: Katalog = KATALOG_BAWAAN): Katalog => structuredClone(k)

beforeEach(async () => {
  gantiDb(buatDb({ indexedDB: new IDBFactory(), IDBKeyRange }))
  await db().open()
})
afterEach(() => pasangKatalog(KATALOG_BAWAAN))

describe('katalog bawaan', () => {
  it('sama dengan konten PRD 7.1', () => {
    expect(daftarMenu()).toHaveLength(26)
    expect(katalog().bahan).toHaveLength(20)
    expect(namaPanjang(cariMenu('jus-mangga')!)).toBe('Jus Mangga')
    expect(namaPanjang(cariMenu('stroberi-pisang')!)).toBe('Stroberi Pisang')
    expect(zKatalog.safeParse(KATALOG_BAWAAN).success).toBe(true)
    // Kanal ojol bawaan nonaktif dulu; owner mengaktifkannya di /owner/usaha.
    expect(daftarKanal().map((k) => k.id)).toEqual(['ambil'])
    expect(katalog().kanal.map((k) => k.id)).toEqual(['ambil', 'ojolA', 'ojolB'])
  })

  it('isi rusak atau kosong dibaca sebagai bawaan', () => {
    expect(bacaKatalog(undefined)).toBe(KATALOG_BAWAAN)
    expect(bacaKatalog({ versi: 1, menu: 'rusak' })).toBe(KATALOG_BAWAAN)
  })
})

describe('katalog kustom', () => {
  it('menu baru, harga Besar, dan persen kanal dari katalog', () => {
    const k = salin()
    k.bahan.push({ id: 'kiwi', nama: 'Kiwi', warna: '#8DBF3C', aktif: true })
    k.menu.push({ slug: 'jus-kiwi', nama: 'Kiwi', kategori: 'jus', harga: 16_000, bahan: ['kiwi'], aktif: true })
    k.ukuranBesar = 6_000
    k.kanal = k.kanal.map((x) => (x.id === 'ojolA' ? { ...x, persen: 25 } : x))
    expect(zKatalog.safeParse(k).success).toBe(true)
    pasangKatalog(k)

    expect(namaPanjang(cariMenu('jus-kiwi')!)).toBe('Jus Kiwi')
    expect(namaBahan('kiwi')).toBe('Kiwi')
    expect(harga(draf('jus-kiwi'))).toBe(16_000)
    expect(harga(draf('jus-kiwi', { besar: true }))).toBe(22_000)
    // 25% dari 16.000 = 20.000
    expect(harga(draf('jus-kiwi'), kanalById('ojolA'))).toBe(20_000)
    expect(total([draf('jus-kiwi'), draf('jus-mangga', { besar: true })])).toBe(16_000 + 20_000)
  })

  it('target stamp dari katalog', () => {
    const k = salin()
    k.usaha.stamp.target = 5
    pasangKatalog(k)
    expect(usaha().stamp.target).toBe(5)
    expect(bisaGratis(5)).toBe(true)
    expect(bisaGratis(4)).toBe(false)
  })

  it('menu nonaktif hilang dari grid dan menahan gelas di keranjang; transaksi lama tetap terbaca', () => {
    const lama = transaksi({ gelas: [gelas('jus-mangga', { gula: 'sedikit' })] })
    const k = salin()
    k.menu = k.menu.map((m) => (m.slug === 'jus-mangga' ? { ...m, aktif: false } : m))
    pasangKatalog(k)

    expect(daftarMenu().some((m) => m.slug === 'jus-mangga')).toBe(false)
    expect(cariMenu('jus-mangga')?.aktif).toBe(false)
    expect(menuTersedia(draf('jus-mangga'))).toBe(false)
    expect(masalahGelas(draf('jus-mangga'), [])).toBe('Menu tidak dijual lagi')
    expect(masalahGelas(draf('jus-alpukat'), [])).toBeUndefined()
    expect(masalahGelas(draf('jus-alpukat'), ['alpukat'])).toBe('Alpukat habis')
    // dampak bahan habis hanya menghitung menu aktif
    expect(dampak(['mangga']).jumlah).toBe(4)

    // Transaksi lama: nama dan harga tersimpan, laporan tetap jalan.
    expect(judulGelas(lama.gelas[0])).toBe('Jus Mangga')
    expect(buatLaporan([lama], { per: 'jam' })).toMatchObject({ penjualan: 14_000, terlaris: [{ nama: 'Jus Mangga', jumlah: 1 }] })
  })

  it('menu yang dihapus tidak membuat harga crash, dan ditahan sebagai masalah', () => {
    const k = salin()
    k.menu = k.menu.filter((m) => m.slug !== 'jus-jeruk')
    pasangKatalog(k)
    expect(harga(draf('jus-jeruk'))).toBe(0)
    expect(masalahGelas(draf('jus-jeruk'), [])).toBe('Menu tidak dijual lagi')
    expect(lengkapiGelas(draf('jus-alpukat')).harga).toBe(15_000)
  })

  it('kategori nonaktif menyembunyikan menunya', () => {
    const k = salin()
    k.kategori = k.kategori.map((x) => (x.id === 'sayur' ? { ...x, aktif: false } : x))
    pasangKatalog(k)
    expect(daftarMenu().some((m) => m.kategori === 'sayur')).toBe(false)
    expect(menuTersedia(draf('wortel-jeruk'))).toBe(false)
  })

  it('data demo selalu memakai katalog bawaan', () => {
    const k = salin()
    k.menu = k.menu.map((m) => ({ ...m, harga: m.harga * 2 }))
    pasangKatalog(k)
    const a = buatDataDemo(Date.parse('2026-12-23T21:00:00+07:00'))
    pasangKatalog(KATALOG_BAWAAN)
    const b = buatDataDemo(Date.parse('2026-12-23T21:00:00+07:00'))
    expect(a.transaksi.map((t) => t.total)).toEqual(b.transaksi.map((t) => t.total))
    pasangKatalog(k)
    expect(katalog()).toBe(k)
  })
})

describe('validasi', () => {
  it('menolak id ganda, tanpa kanal Ambil, bahan atau kategori yang tidak ada', () => {
    const dup = salin()
    dup.menu.push({ ...dup.menu[0] })
    expect(zKatalog.safeParse(dup).success).toBe(false)

    const tanpaAmbil = salin()
    tanpaAmbil.kanal = tanpaAmbil.kanal.filter((x) => x.id !== 'ambil')
    expect(zKatalog.safeParse(tanpaAmbil).success).toBe(false)

    const bahan = salin()
    bahan.menu[0] = { ...bahan.menu[0], bahan: ['tidak-ada'] }
    expect(zKatalog.safeParse(bahan).success).toBe(false)

    const kat = salin()
    kat.menu[0] = { ...kat.menu[0], kategori: 'tidak-ada' }
    expect(zKatalog.safeParse(kat).success).toBe(false)

    const harga = salin()
    harga.menu[0] = { ...harga.menu[0], harga: -1 }
    expect(zKatalog.safeParse(harga).success).toBe(false)
  })
})

describe('simpan katalog', () => {
  it('menyimpan katalog valid ke meta dan menolak yang rusak dengan pesan jelas', async () => {
    const k = salin()
    k.usaha.nama = 'Braga Juice Dago'
    await simpanKatalog(k)
    expect(bacaKatalog(await bacaMeta('katalog')).usaha.nama).toBe('Braga Juice Dago')

    const rusak = salin()
    rusak.kanal = rusak.kanal.filter((x) => x.id !== 'ambil')
    await expect(simpanKatalog(rusak)).rejects.toThrow('Kanal Ambil wajib ada.')

    await kembalikanKatalogBawaan()
    expect(await bacaMeta('katalog')).toBeUndefined()
  })

  it('pesanan dengan menu yang tidak dijual lagi ditolak', async () => {
    await bukaShift({ kasir: 'Wulan', modalAwal: 200_000 })
    const k = salin()
    k.menu = k.menu.map((m) => (m.slug === 'jus-mangga' ? { ...m, aktif: false } : m))
    pasangKatalog(k)
    await expect(selesaikanPesanan({ id: 't-1', gelas: [draf('jus-mangga')], nama: '', kanal: 'ambil', metode: 'tunai', uang: [20_000] })).rejects.toThrow('tidak dijual lagi')
  })
})

describe('integritas katalog (Milestone 3)', () => {
  const lama = () => salin()
  const kosong = () => hitungPemakaian([])

  it('menu yang pernah dijual tidak bisa dihapus, menu yang belum pernah dijual boleh', () => {
    const pakai = hitungPemakaian([transaksi({ gelas: [gelas('jus-mangga')] })])
    const tanpaMangga = salin()
    tanpaMangga.menu = tanpaMangga.menu.filter((m) => m.slug !== 'jus-mangga')
    expect(() => cekIntegritas(lama(), tanpaMangga, pakai)).toThrow('Menu Mangga sudah pernah dijual. Nonaktifkan saja, jangan dihapus.')
    const tanpaJeruk = salin()
    tanpaJeruk.menu = tanpaJeruk.menu.filter((m) => m.slug !== 'jus-jeruk')
    expect(() => cekIntegritas(lama(), tanpaJeruk, pakai)).not.toThrow()
  })

  it('bahan yang masih dipakai menu aktif tidak bisa dinonaktifkan', () => {
    const k = salin()
    k.bahan = k.bahan.map((b) => (b.id === 'kopi' ? { ...b, aktif: false } : b))
    expect(() => cekIntegritas(lama(), k, kosong())).toThrow('Bahan Kopi masih dipakai menu aktif: Alpukat Kopi.')
    k.menu = k.menu.map((m) => (m.slug === 'alpukat-kopi' ? { ...m, aktif: false } : m))
    expect(() => cekIntegritas(lama(), k, kosong())).not.toThrow()
  })

  it('harga harus kelipatan 500, Tambahan wajib ada, racik cukup buah', () => {
    const harga = salin()
    harga.menu[0] = { ...harga.menu[0], harga: 15_250 }
    expect(() => cekIntegritas(lama(), harga, kosong())).toThrow('Harga Alpukat harus kelipatan 500.')
    const tambahan = salin()
    tambahan.kategori = tambahan.kategori.filter((x) => x.id !== 'tambahan')
    expect(() => cekIntegritas(lama(), tambahan, kosong())).toThrow('Kategori Tambahan wajib ada.')
    const racik = salin()
    racik.racik.buah = racik.racik.buah.slice(0, 2)
    expect(() => cekIntegritas(lama(), racik, kosong())).toThrow('Racik sendiri butuh minimal 3 buah.')
  })

  it('topping yang pernah dipakai tidak bisa dihapus', () => {
    const pakai = hitungPemakaian([transaksi({ gelas: [gelas('jus-mangga', { topping: ['chia'] })] })])
    const k = salin()
    k.topping = k.topping.filter((t) => t.id !== 'chia')
    expect(() => cekIntegritas(lama(), k, pakai)).toThrow('Topping Chia sudah pernah dipakai.')
  })

  it('id dari nama: huruf kecil, tanda hubung, unik', () => {
    expect(idDariNama('Jus Kiwi', [])).toBe('jus-kiwi')
    expect(idDariNama('Jus Kiwi', ['jus-kiwi'])).toBe('jus-kiwi-2')
    expect(idDariNama('Racik', [])).toBe('racik-2')
    expect(idDariNama('  Ès Teh!! ', [])).toBe('es-teh')
  })

  it('simpan katalog menolak pelanggaran integritas dan membuang foto yang tidak dipakai', async () => {
    await db().transaksi.add(transaksi({ gelas: [gelas('jus-mangga')] }))
    const hapus = salin()
    hapus.menu = hapus.menu.filter((m) => m.slug !== 'jus-mangga')
    await expect(simpanKatalog(hapus)).rejects.toThrow('sudah pernah dijual')

    await db().foto.bulkAdd([
      { id: 'f-pakai', blob: new Blob(['a']), tipe: 'image/webp', dibuatPada: 1 },
      { id: 'f-yatim', blob: new Blob(['b']), tipe: 'image/webp', dibuatPada: 1 },
    ])
    const k = salin()
    k.bahan.push({ id: 'kiwi', nama: 'Kiwi', warna: '#8DBF3C', aktif: true })
    k.menu.push({ slug: 'jus-kiwi', nama: 'Kiwi', kategori: 'jus', harga: 16_000, bahan: ['kiwi'], fotoId: 'f-pakai', aktif: true })
    await simpanKatalog(k)
    expect(await db().foto.toCollection().primaryKeys()).toEqual(['f-pakai'])
    expect(bacaKatalog(await bacaMeta('katalog')).menu.at(-1)).toMatchObject({ slug: 'jus-kiwi', fotoId: 'f-pakai' })
  })
})
