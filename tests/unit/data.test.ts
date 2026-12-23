/** Uji Tahap 8: stiker, CSV, cadangan, pulihkan, hapus data lama, penyimpanan penuh. */
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb'
import { beforeEach, describe, expect, it } from 'vitest'
import { buatDb, db, gantiDb } from '@/lib/db'
import { bagiKustom, bungkus, halamanStiker, UKURAN_KUSTOM } from '@/lib/stiker'
import { BOM, csvGelas, csvTransaksi, namaFileCsv, sel } from '@/lib/csv'
import { bacaCadangan, buatCadangan, pulihkan, ringkasCadangan } from '@/lib/cadangan'
import { muatDemo } from '@/lib/demo'
import { adalahPenuh, hapusDataLama, simpanTertahan, simpanUlangSekarang } from '@/lib/penyimpanan'
import { epochJakarta } from '@/lib/waktu'
import { useUi } from '@/store/ui'
import { gelas, transaksi } from './bantu'

const SEKARANG = epochJakarta('2026-12-23', 21, 5)

beforeEach(async () => {
  gantiDb(buatDb({ indexedDB: new IDBFactory(), IDBKeyRange }))
  await db().open()
})

describe('stiker', () => {
  it('satu halaman per gelas, Tambahan tidak mendapat stiker, "1 dari n" menghitung gelas berstiker', () => {
    const t = transaksi({ gelas: [gelas('jus-mangga', { besar: true, gula: 'sedikit' }), gelas('salad-buah'), gelas('jus-alpukat', { es: 'tanpa' })] })
    const h = halamanStiker(t)
    expect(h).toHaveLength(2)
    expect(h.map((x) => `${x.ke} dari ${x.dari}`)).toEqual(['1 dari 2', '2 dari 2'])
    expect(h[0].kustom).toBe('GULA SEDIKIT')
    expect(h[0].pt).toBe(10)
  })

  it('cetak ulang satu gelas tetap memakai urutan aslinya', () => {
    const g = [gelas('jus-mangga'), gelas('jus-jeruk'), gelas('jus-jambu')]
    const h = halamanStiker(transaksi({ gelas: g }), [g[2].id])
    expect(h).toHaveLength(1)
    expect(h[0].ke).toBe(3)
  })

  it('kustom panjang mengecil sampai 7 pt, lalu lanjut ke stiker bertanda lanjutan, tanpa memotong teks', () => {
    const sedang = 'gula sedikit, es sedikit, + chia, + yogurt'
    const b1 = bagiKustom(sedang)
    expect(b1).toHaveLength(1)
    expect(b1[0].pt).toBeLessThan(10)
    expect(b1[0].pt).toBeGreaterThanOrEqual(7)

    const panjang = 'tanpa gula, es sedikit, + chia, + yogurt, + nata de coco, + selasih, pisah es, jangan terlalu kental, sedotan kertas, tutup rapat'
    const b2 = bagiKustom(panjang)
    expect(b2.length).toBeGreaterThan(1)
    expect(b2.every((b) => b.pt === UKURAN_KUSTOM[UKURAN_KUSTOM.length - 1])).toBe(true)
    // Tidak ada kata yang hilang.
    expect(b2.map((b) => b.teks).join(' ').replace(/\u00a0/g, ' ')).toBe(panjang.toUpperCase())
    expect(b2.some((b) => /\+$/.test(b.teks))).toBe(false)
  })

  it('bungkus kata tidak melebihi lebar baris', () => {
    expect(bungkus('aaa bbb ccc', 7)).toEqual(['aaa bbb', 'ccc'])
    expect(bungkus('abcdefghij', 4)).toEqual(['abcd', 'efgh', 'ij'])
  })
})

describe('csv', () => {
  it('pemisah titik koma, BOM, dan sel dikutip bila perlu', () => {
    expect(sel('Bu Rina; Semarang')).toBe('"Bu Rina; Semarang"')
    expect(sel('kata "kutip"')).toBe('"kata ""kutip"""')
    expect(sel(15000)).toBe('15000')
    const isi = csvTransaksi([transaksi({ gelas: [gelas('jus-mangga')], nomor: 7 })])
    expect(isi.startsWith(BOM)).toBe(true)
    const [kepala, baris] = isi.slice(1).trim().split('\r\n')
    expect(kepala.split(';')[0]).toBe('tanggal')
    expect(baris.split(';').slice(0, 2)).toEqual(['2026-12-23', '007'])
  })

  it('CSV gelas menandai gelas yang diganti dan ukuran', () => {
    const lama = { ...gelas('jus-mangga', { besar: true }), digantiOleh: 'x' }
    const baru = { ...gelas('stroberi-pisang'), id: 'x', menggantikan: lama.id }
    const isi = csvGelas([transaksi({ gelas: [lama, baru] })])
    const baris = isi.slice(1).trim().split('\r\n').slice(1)
    expect(baris[0]).toContain(';Besar;')
    expect(baris[0]).toContain(';diganti;')
    expect(baris[1]).toContain(';pengganti;')
  })

  it('nama file', () => {
    expect(namaFileCsv('transaksi', '2026-12-23')).toBe('braga-juice-transaksi-2026-12-23.csv')
    expect(namaFileCsv('gelas', '2026-12-17', '2026-12-23')).toBe('braga-juice-gelas-2026-12-17-sampai-2026-12-23.csv')
  })
})

describe('cadangan', () => {
  it('unduh lalu pulihkan menghasilkan data yang sama, draft tidak ikut', async () => {
    await muatDemo(SEKARANG)
    await db().meta.put({ kunci: 'draft', nilai: { gelas: [] } })
    const f = await buatCadangan(SEKARANG)
    expect(f).toMatchObject({ aplikasi: 'braga-juice', versi: 2, dibuat: '2026-12-23T21:05:00+07:00' })
    expect(f.data.meta.some((m) => m.kunci === 'draft')).toBe(false)
    const teks = JSON.stringify(f)

    await Promise.all([db().transaksi.clear(), db().shift.clear()])
    const baca = bacaCadangan(teks)
    expect(ringkasCadangan(baca).transaksi).toBe(f.data.transaksi.length)
    await pulihkan(baca)
    expect(await db().transaksi.count()).toBe(f.data.transaksi.length)
    expect(await db().shift.count()).toBe(f.data.shift.length)
    expect(await db().stamp.get('081200000000')).toMatchObject({ saldo: 9 })
  })

  it('file lain, versi lebih baru, dan isi rusak ditolak dengan pesan jelas', async () => {
    expect(() => bacaCadangan('bukan json')).toThrow(/bukan file cadangan Braga Juice/)
    expect(() => bacaCadangan(JSON.stringify({ aplikasi: 'pentol', versi: 1 }))).toThrow(/bukan cadangan Braga Juice/)
    expect(() => bacaCadangan(JSON.stringify({ aplikasi: 'braga-juice', versi: 3, dibuat: '', data: {} }))).toThrow(/lebih baru/)
    const rusak = { aplikasi: 'braga-juice', versi: 1, dibuat: '', data: { shift: [{ id: 1 }], transaksi: [], kas: [], stamp: [], bahanHabis: [], meta: [] } }
    expect(() => bacaCadangan(JSON.stringify(rusak))).toThrow(/rusak di bagian shift, baris ke-1/)
  })

  it('pulihkan gagal di tengah tidak mengubah data (satu transaksi)', async () => {
    await muatDemo(SEKARANG)
    const sebelum = await db().transaksi.count()
    const f = await buatCadangan(SEKARANG)
    // id ganda membuat bulkAdd gagal
    f.data.transaksi.push({ ...f.data.transaksi[0] })
    await expect(pulihkan(f)).rejects.toThrow()
    expect(await db().transaksi.count()).toBe(sebelum)
  })
})

describe('penyimpanan penuh', () => {
  it('hapus data lebih dari 90 hari: hanya shift tertutup lama beserta transaksi dan kasnya, stamp tetap', async () => {
    const d = db()
    await d.shift.bulkAdd([
      { id: 'lama', tanggal: '2026-08-01', urutan: 1, kasir: 'Wulan', modalAwal: 0, dibukaPada: 0, ditutupPada: 1 },
      { id: 'baru', tanggal: '2026-12-01', urutan: 1, kasir: 'Wulan', modalAwal: 0, dibukaPada: 0, ditutupPada: 1 },
    ])
    await d.transaksi.bulkAdd([transaksi({ gelas: [gelas('jus-mangga')], shiftId: 'lama', tanggal: '2026-08-01' }), transaksi({ gelas: [gelas('jus-mangga')], shiftId: 'baru', tanggal: '2026-12-01' })])
    await d.kas.add({ id: 'k1', shiftId: 'lama', tanggal: '2026-08-01', jenis: 'keluar', nominal: 1000, keterangan: 'Galon', pada: 0 })
    await d.stamp.add({ hp: '081200000000', nama: 'Bu Rina', saldo: 3, dibuatPada: 0 })
    const h = await hapusDataLama(SEKARANG)
    expect(h).toEqual({ shift: 1, transaksi: 1 })
    expect(await d.shift.toCollection().primaryKeys()).toEqual(['baru'])
    expect(await d.kas.count()).toBe(0)
    expect(await d.stamp.count()).toBe(1)
  })

  it('QuotaExceededError dikenali walau dibungkus', () => {
    expect(adalahPenuh(new DOMException('x', 'QuotaExceededError'))).toBe(true)
    expect(adalahPenuh({ name: 'AbortError', inner: { name: 'QuotaExceededError' } })).toBe(true)
    expect(adalahPenuh(new Error('lain'))).toBe(false)
  })

  it('data ditahan saat penuh lalu tersimpan ulang dengan aksi yang sama', async () => {
    let coba = 0
    const p = simpanTertahan('Transaksi 024', async () => {
      coba++
      if (coba === 1) throw new DOMException('penuh', 'QuotaExceededError')
      return 'tersimpan'
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(useUi.getState().tertahan).toEqual({ label: 'Transaksi 024' })
    await simpanUlangSekarang()
    await expect(p).resolves.toBe('tersimpan')
    expect(coba).toBe(2)
    expect(useUi.getState().tertahan).toBeNull()
  })
})

describe('cadangan versi 2 (Milestone 4)', () => {
  it('ikut akun, katalog, dan foto; pulihkan mengembalikan semuanya', async () => {
    const { pastikanAkun, simpanKatalog, masukDenganPin } = await import('@/lib/aksi')
    const { KATALOG_BAWAAN } = await import('@/lib/katalog')
    await muatDemo(SEKARANG)
    await pastikanAkun()
    await db().foto.add({ id: 'f-kiwi', blob: new Blob([new Uint8Array([1, 2, 3, 250])], { type: 'image/webp' }), tipe: 'image/webp', dibuatPada: 1 })
    const k = structuredClone(KATALOG_BAWAAN)
    k.usaha.nama = 'Braga Juice Dago'
    k.bahan.push({ id: 'kiwi', nama: 'Kiwi', warna: '#8DBF3C', fotoId: 'f-kiwi', aktif: true })
    await simpanKatalog(k)

    const f = await buatCadangan(SEKARANG)
    expect(f.versi).toBe(2)
    expect(f.data.akun).toHaveLength(2)
    expect(f.data.foto).toEqual([expect.objectContaining({ id: 'f-kiwi', data: 'data:image/webp;base64,AQID+g==' })])
    const teks = JSON.stringify(f)

    // Ubah semuanya, lalu pulihkan.
    await db().akun.clear()
    await db().foto.clear()
    await db().meta.delete('katalog')
    await pulihkan(bacaCadangan(teks))
    expect(await masukDenganPin('4321')).toMatchObject({ nama: 'Pemilik', role: 'owner' })
    const kat = (await db().meta.get('katalog'))?.nilai as { usaha: { nama: string } }
    expect(kat.usaha.nama).toBe('Braga Juice Dago')
    const foto = await db().foto.get('f-kiwi')
    expect([...new Uint8Array(await foto!.blob.arrayBuffer())]).toEqual([1, 2, 3, 250])
    expect(ringkasCadangan(bacaCadangan(teks))).toMatchObject({ akun: 2, foto: 1, menu: 26 })
  })

  it('file versi 1 tetap bisa dipulihkan: akun di perangkat dipertahankan, katalog kembali bawaan', async () => {
    const { pastikanAkun, masukDenganPin, tambahAkun } = await import('@/lib/aksi')
    await muatDemo(SEKARANG)
    await pastikanAkun()
    await tambahAkun({ nama: 'Rani', role: 'kasir', pin: '5678' })
    const v2 = await buatCadangan(SEKARANG)
    const v1 = { aplikasi: 'braga-juice', versi: 1, dibuat: v2.dibuat, data: { ...v2.data, akun: undefined, foto: undefined } }
    await db().meta.put({ kunci: 'katalog', nilai: { rusak: true } })
    const f = bacaCadangan(JSON.stringify(v1))
    expect(ringkasCadangan(f).akun).toBeUndefined()
    await pulihkan(f)
    expect(await masukDenganPin('5678')).toMatchObject({ nama: 'Rani' })
    expect(await db().meta.get('katalog')).toBeUndefined()
  })

  it('file dengan akun tanpa owner aktif ditolak', async () => {
    const { pastikanAkun } = await import('@/lib/aksi')
    await pastikanAkun()
    const f = await buatCadangan(SEKARANG)
    f.data.akun = f.data.akun!.map((a) => ({ ...a, role: 'kasir' as const }))
    expect(() => bacaCadangan(JSON.stringify(f))).toThrow('tidak punya akun owner aktif')
  })

  it('reset data demo tidak mengubah katalog dan akun', async () => {
    const { pastikanAkun, simpanKatalog, tambahAkun } = await import('@/lib/aksi')
    const { KATALOG_BAWAAN } = await import('@/lib/katalog')
    await pastikanAkun()
    await tambahAkun({ nama: 'Rani', role: 'kasir', pin: '5678' })
    const k = structuredClone(KATALOG_BAWAAN)
    k.ukuranBesar = 6_000
    await simpanKatalog(k)
    await muatDemo(SEKARANG)
    expect(((await db().meta.get('katalog'))?.nilai as { ukuranBesar: number }).ukuranBesar).toBe(6_000)
    expect(await db().akun.count()).toBe(3)
    expect(await db().transaksi.count()).toBeGreaterThan(0)
  })
})
