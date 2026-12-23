/** Uji aksi Dexie dengan fake-indexeddb (PRD 12 tahap 3). */
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb'
import { beforeEach, describe, expect, it } from 'vitest'
import { buatDb, db, gantiDb } from '@/lib/db'
import {
  aturJam, batalkan, bukaShift, catatKas, catatPengembalian, gantiMenu, hapusKartu, panggil, mulaiRacik, sudahDiambil,
  selesaikanPesanan, simpanBahan, tutupShift, AksiGagal, type InputPesanan,
} from '@/lib/aksi'
import { buatDataDemo, muatDemo } from '@/lib/demo'
import { penjualan } from '@/lib/laporan'
import { epochJakarta } from '@/lib/waktu'
import { draf } from './bantu'

let jam = epochJakarta('2026-12-23', 10, 0)
const majuMenit = (n: number) => (jam += n * 60_000)

beforeEach(async () => {
  gantiDb(buatDb({ indexedDB: new IDBFactory(), IDBKeyRange }))
  await db().open()
  jam = epochJakarta('2026-12-23', 10, 0)
  aturJam(() => jam)
})

const pesanan = (o: Partial<InputPesanan> = {}): InputPesanan => ({
  id: `t-${Math.random()}`,
  gelas: [draf('jus-mangga', { besar: true, gula: 'sedikit' }), draf('jus-alpukat', { es: 'tanpa' }), draf('stroberi-pisang', { topping: ['chia'] }), draf('jus-jambu', { gula: 'tanpa', es: 'sedikit' }), draf('wortel-jeruk', { besar: true })],
  nama: 'Dinda',
  kanal: 'ambil',
  metode: 'tunai',
  uang: [100_000],
  ...o,
})

describe('shift', () => {
  it('hanya satu shift terbuka, dua tab bersamaan ditolak', async () => {
    const hasil = await Promise.allSettled([bukaShift({ kasir: 'Wulan', modalAwal: 200_000 }), bukaShift({ kasir: 'Pemilik', modalAwal: 100_000 })])
    expect(hasil.filter((h) => h.status === 'fulfilled')).toHaveLength(1)
    expect(hasil.find((h) => h.status === 'rejected')).toMatchObject({ reason: expect.any(AksiGagal) })
    expect(await db().shift.count()).toBe(1)
  })

  it('nomor melanjutkan di shift kedua tanggal sama, lalu 001 di tanggal baru', async () => {
    await bukaShift({ kasir: 'Wulan', modalAwal: 200_000 })
    await selesaikanPesanan(pesanan())
    const b = await selesaikanPesanan(pesanan())
    expect(b.nomor).toBe(2)
    await tutupShift({ dihitung: 0 })
    majuMenit(60)
    const s2 = await bukaShift({ kasir: 'Pemilik', modalAwal: 100_000 })
    expect(s2.shift.urutan).toBe(2)
    expect((await selesaikanPesanan(pesanan())).nomor).toBe(3)
    await tutupShift({ dihitung: 0 })
    jam = epochJakarta('2026-12-24', 9, 0)
    await bukaShift({ kasir: 'Wulan', modalAwal: 200_000 })
    expect((await selesaikanPesanan(pesanan())).nomor).toBe(1)
  })

  it('lewat tengah malam: tanggal usaha tetap tanggal shift dibuka', async () => {
    await bukaShift({ kasir: 'Wulan', modalAwal: 200_000 })
    await selesaikanPesanan(pesanan())
    jam = epochJakarta('2026-12-24', 0, 10)
    const t = await selesaikanPesanan(pesanan())
    expect(t.tanggal).toBe('2026-12-23')
    expect(t.nomor).toBe(2)
  })
})

describe('selesaikanPesanan', () => {
  beforeEach(async () => {
    await bukaShift({ kasir: 'Wulan', modalAwal: 200_000 })
  })

  it('S3: total 88.000, kembalian 12.000, status Menunggu', async () => {
    const t = await selesaikanPesanan(pesanan())
    expect([t.total, t.bayar.kembalian, t.antrian, t.nomor]).toEqual([88_000, 12_000, 'menunggu', 1])
  })

  it('ketukan ganda hanya membuat satu transaksi dan satu nomor', async () => {
    const p = pesanan()
    const [a, b] = await Promise.all([selesaikanPesanan(p), selesaikanPesanan(p)])
    expect(a.nomor).toBe(b.nomor)
    expect(await db().transaksi.count()).toBe(1)
  })

  it('mengosongkan draft', async () => {
    await db().meta.put({ kunci: 'draft', nilai: { gelas: [] } })
    await selesaikanPesanan(pesanan())
    expect(await db().meta.get('draft')).toBeUndefined()
  })

  it('menolak gelas yang bahannya habis dan uang kurang', async () => {
    await simpanBahan(['mangga'])
    await expect(selesaikanPesanan(pesanan())).rejects.toThrow(AksiGagal)
    await simpanBahan([])
    await expect(selesaikanPesanan(pesanan({ uang: [50_000] }))).rejects.toThrow('Uang tunai kurang.')
  })

  it('ojol wajib nomor aplikasi', async () => {
    await expect(selesaikanPesanan(pesanan({ kanal: 'ojolA', metode: 'aplikasi', uang: [] }))).rejects.toThrow('Isi nomor aplikasi.')
    const t = await selesaikanPesanan(pesanan({ kanal: 'ojolA', metode: 'aplikasi', uang: [], nomorAplikasi: '4821' }))
    expect(t.total).toBe(106_500)
    expect(t.bayar.tunai).toBe(0)
  })

  it('stamp: kartu baru, gratis, lalu batal menarik stamp', async () => {
    const hp = '081234567890'
    await selesaikanPesanan(pesanan({ gelas: Array.from({ length: 9 }, () => draf('jus-jambu')), uang: [200_000], stamp: { hp, nama: 'Rina' } }))
    expect((await db().stamp.get(hp))?.saldo).toBe(9)
    const t = await selesaikanPesanan(pesanan({ gelas: [draf('jus-alpukat', { gratis: true }), draf('jus-jambu')], uang: [12_000], stamp: { hp, nama: '' } }))
    expect(t.total).toBe(12_000)
    expect((await db().stamp.get(hp))?.saldo).toBe(1)
    await batalkan({ trxId: t.id, alasan: 'Salah input' })
    expect((await db().stamp.get(hp))?.saldo).toBe(9)
  })

  it('total Rp0 dicatat sebagai tunai 0', async () => {
    const hp = '081200000000'
    await db().stamp.put({ hp, nama: 'Bu Rina', saldo: 9, dibuatPada: 0 })
    const t = await selesaikanPesanan(pesanan({ gelas: [draf('jus-alpukat', { gratis: true })], metode: 'qris', uang: [], stamp: { hp, nama: '' } }))
    expect([t.total, t.bayar.metode, t.bayar.tunai]).toEqual([0, 'tunai', 0])
  })
})

describe('antrian, ganti menu, batal, tutup shift', () => {
  beforeEach(async () => {
    await bukaShift({ kasir: 'Wulan', modalAwal: 200_000 })
  })

  it('Menunggu, Diracik, Siap, Diambil', async () => {
    const t = await selesaikanPesanan(pesanan())
    expect((await mulaiRacik(t.id)).antrian).toBe('diracik')
    expect((await panggil(t.id)).dipanggilPada).toBeDefined()
    expect((await sudahDiambil(t.id)).antrian).toBe('diambil')
  })

  it('ganti menu tunai: laci berkurang selisih, stamp tidak berubah', async () => {
    const t = await selesaikanPesanan(pesanan({ gelas: [draf('mangga-yogurt', { gula: 'sedikit' })], uang: [22_000] }))
    await simpanBahan(['mangga'])
    const g = await gantiMenu({ trxId: t.id, gelasId: t.gelas[0].id, slugBaru: 'stroberi-pisang' })
    expect(g.selisih).toBe(2_000)
    expect(g.gelas.gula).toBe('sedikit')
    expect(g.transaksi.gelas).toHaveLength(2)
    expect(g.transaksi.gelas[0].digantiOleh).toBe(g.gelas.id)
    expect(penjualan(g.transaksi)).toBe(20_000)
    await expect(gantiMenu({ trxId: t.id, gelasId: t.gelas[0].id, slugBaru: 'pisang-cokelat' })).rejects.toThrow('sudah diganti')
    const s = await tutupShift({ dihitung: 220_000 })
    expect(s.seharusnya).toBe(220_000)
  })

  it('ganti menu aplikasi: tidak ada pengembalian', async () => {
    const t = await selesaikanPesanan(pesanan({ gelas: [draf('jus-mangga')], kanal: 'ojolA', metode: 'aplikasi', uang: [], nomorAplikasi: '1' }))
    await simpanBahan(['mangga'])
    const g = await gantiMenu({ trxId: t.id, gelasId: t.gelas[0].id, slugBaru: 'jus-jeruk' })
    expect(g.transaksi.pengembalian).toHaveLength(0)
    expect(penjualan(g.transaksi)).toBe(17_000)
  })

  it('batal belum dikembalikan, lalu Catat pengembalian di shift berikutnya', async () => {
    const t = await selesaikanPesanan(pesanan({ gelas: [draf('jus-alpukat'), draf('jus-jambu')], uang: [27_000] }))
    const b = await batalkan({ trxId: t.id, alasan: 'Pembeli batal', lewat: 'belum' })
    expect([b.status, b.antrian, b.pengembalian[0].lewat]).toEqual(['dibatalkan', 'diambil', 'belum'])
    const s1 = await tutupShift({ dihitung: 227_000 })
    expect(s1.selisih).toBe(0)
    await bukaShift({ kasir: 'Wulan', modalAwal: 200_000 })
    await catatPengembalian({ trxId: t.id, pengembalianId: b.pengembalian[0].id, lewat: 'laci' })
    const s2 = await tutupShift({ dihitung: 173_000 })
    expect(s2.seharusnya).toBe(173_000)
    expect((await db().shift.get(s1.id))?.seharusnya).toBe(227_000)
  })

  it('batal: alasan wajib, Lainnya wajib teks', async () => {
    const t = await selesaikanPesanan(pesanan())
    await expect(batalkan({ trxId: t.id, alasan: '' })).rejects.toThrow('Pilih alasan dulu.')
    await expect(batalkan({ trxId: t.id, alasan: 'Lainnya' })).rejects.toThrow('Tulis alasannya.')
  })

  it('kas masuk dan keluar ikut laci', async () => {
    await catatKas({ jenis: 'masuk', nominal: 50_000, keterangan: 'Tambah receh' })
    await catatKas({ jenis: 'keluar', nominal: 77_000, keterangan: 'Es batu' })
    const s = await tutupShift({ pecahan: { '100000': 1, '50000': 1, '20000': 1, koin: 3 } })
    expect([s.dihitung, s.seharusnya, s.selisih]).toEqual([173_000, 173_000, 0])
  })

  it('hapus kartu stamp mengosongkan nomor di transaksi lama', async () => {
    const hp = '081299999999'
    const t = await selesaikanPesanan(pesanan({ stamp: { hp, nama: 'Ani' } }))
    await hapusKartu(hp)
    expect(await db().stamp.get(hp)).toBeUndefined()
    expect((await db().transaksi.get(t.id))?.stamp).toMatchObject({ hp: '', nama: '', masuk: 5 })
  })
})

describe('data contoh', () => {
  const kini = epochJakarta('2026-12-23', 16, 27)
  it('hasilnya sama setiap kali', () => {
    expect(JSON.stringify(buatDataDemo(kini))).toBe(JSON.stringify(buatDataDemo(kini)))
  })
  it('hari ini sesuai canvas dan bisa dimuat', async () => {
    const d = await muatDemo(kini)
    const hari = d.transaksi.filter((t) => t.tanggal === '2026-12-23')
    expect(hari).toHaveLength(24)
    const no = (n: number) => hari.find((t) => t.nomor === n)!
    expect(no(16).status).toBe('dibatalkan')
    expect([21, 22, 23].map((n) => no(n).antrian)).toEqual(['menunggu', 'menunggu', 'menunggu'])
    expect([18, 19].map((n) => no(n).antrian)).toEqual(['diracik', 'diracik'])
    expect([17, 20].map((n) => no(n).antrian)).toEqual(['siap', 'siap'])
    expect([no(18).total, no(19).total, no(20).total, no(21).total, no(22).total, no(23).total, no(24).total]).toEqual([88_000, 25_000, 45_000, 31_500, 27_000, 22_000, 22_000])
    expect(d.shift.filter((s) => !s.ditutupPada)).toHaveLength(1)
    expect(d.shift).toHaveLength(15)
    for (const tgl of new Set(d.transaksi.filter((t) => t.tanggal !== '2026-12-23').map((t) => t.tanggal))) {
      const n = d.transaksi.filter((t) => t.tanggal === tgl).length
      expect(n).toBeGreaterThanOrEqual(50)
      expect(n).toBeLessThanOrEqual(80)
    }
    expect(d.shift.filter((s) => s.ditutupPada).every((s) => Math.abs(s.selisih!) <= 5_000)).toBe(true)
    expect(await db().transaksi.count()).toBe(d.transaksi.length)
    expect((await db().stamp.get('081200000000'))?.saldo).toBe(9)
    // nomor berikutnya hari ini 025
    aturJam(() => kini)
    const t = await selesaikanPesanan(pesanan())
    expect(t.nomor).toBe(25)
  })
})
