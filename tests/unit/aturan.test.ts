/** Uji wajib PRD 6.6. */
import { describe, expect, it } from 'vitest'
import { kanalById, total } from '@/lib/harga'
import { bagianTunai, kembalian } from '@/lib/bayar'
import { dampak, mati, toppingTersedia } from '@/lib/bahan'
import { saldoBaru, saldoSaatDibatal, stampMasuk } from '@/lib/stamp'
import { nominalBatal, penjualan, qrisBersih, tunaiBersih } from '@/lib/laporan'
import { nomorBerikutnya, rincianLaci, selisih } from '@/lib/shift'
import { buatPengganti, lewatPengembalianGanti } from '@/lib/gantiMenu'
import { tanggalJakarta, epochJakarta } from '@/lib/waktu'
import type { Kas, Transaksi } from '@/lib/tipe'
import { draf, gelas, kembali, transaksi } from './bantu'

const ojolA = kanalById('ojolA')

/** Lima gelas Dinda di S3. */
const lima = () => [
  draf('jus-mangga', { besar: true, gula: 'sedikit' }),
  draf('jus-alpukat', { es: 'tanpa' }),
  draf('stroberi-pisang', { topping: ['chia'] }),
  draf('jus-jambu', { gula: 'tanpa', es: 'sedikit' }),
  draf('wortel-jeruk', { besar: true }),
]

describe('harga (6.1)', () => {
  it('Pesanan S3: 5 gelas Dinda = 88.000', () => {
    expect(total(lima())).toBe(88_000)
  })
  it('Pesanan S3 di Ojol A = 106.500', () => {
    expect(total(lima(), ojolA)).toBe(106_500)
  })
  it('Racik Mangga + Stroberi, Besar = 25.000', () => {
    expect(total([draf('racik', { besar: true }, ['mangga', 'stroberi'])])).toBe(25_000)
  })
  it('Ojol S11: Jus Mangga + Jus Jeruk di Ojol A = 17.000 + 14.500 = 31.500', () => {
    const a = gelas('jus-mangga', {}, 'ojolA')
    const b = gelas('jus-jeruk', {}, 'ojolA')
    expect([a.harga, b.harga]).toEqual([17_000, 14_500])
    expect(total([draf('jus-mangga'), draf('jus-jeruk')], ojolA)).toBe(31_500)
  })
  it('Pembulatan per gelas: Jus Mangga Besar + chia di Ojol A = 26.500', () => {
    expect(total([draf('jus-mangga', { besar: true, topping: ['chia'] })], ojolA)).toBe(26_500)
  })
  it('Gratis dengan tambahan: Alpukat Besar + chia gratis dibayar 8.000', () => {
    expect(gelas('jus-alpukat', { besar: true, topping: ['chia'], gratis: true }).dibayar).toBe(8_000)
  })
  it('Harga khusus kanal: persen hanya untuk ukuran dan topping', () => {
    const k = { ...ojolA, hargaKhusus: { 'jus-mangga': 15_000 } }
    expect(total([draf('jus-mangga')], k)).toBe(15_000)
    expect(total([draf('jus-mangga', { besar: true })], k)).toBe(21_000)
  })
})

describe('bayar (6.2)', () => {
  it('Tunai: total 88.000 dibayar 100rb, kembalian 12.000', () => {
    const t = bagianTunai('tunai', 88_000)
    expect(kembalian([100_000], t)).toBe(12_000)
  })
  it('Campur S6: total 45.000, QRIS 30.000, tunai 20rb', () => {
    const t = bagianTunai('campur', 45_000, 30_000)
    expect(t).toBe(15_000)
    expect(kembalian([20_000], t)).toBe(5_000)
  })
})

describe('stamp (6.5)', () => {
  const gs = [gelas('jus-alpukat', { gratis: true }), gelas('jus-jambu')]
  it('Stamp S12: saldo 9, Alpukat gratis, Jambu 12.000 = total 12.000, saldo 1', () => {
    expect(total(gs)).toBe(12_000)
    expect(saldoBaru(9, true, stampMasuk(gs, 'ambil'))).toBe(1)
  })
  it('Stamp dibatalkan: saldo kembali 9', () => {
    expect(saldoSaatDibatal(1, true, stampMasuk(gs, 'ambil'))).toBe(9)
  })
  it('Kanal ojol tidak mendapat stamp, Tambahan tidak dihitung', () => {
    expect(stampMasuk([gelas('jus-jambu')], 'ojolA')).toBe(0)
    expect(stampMasuk([gelas('air-mineral'), gelas('jus-jambu')], 'ambil')).toBe(1)
  })
})

/** Gelas lama 22.000 (Mangga Yogurt) diganti 20.000 (Stroberi Pisang). */
function gantiDua(metode: 'tunai' | 'qris') {
  const lama = gelas('mangga-yogurt')
  const baru = buatPengganti(lama, 'stroberi-pisang', 'ambil', ['mangga'], 'g-baru')
  const sel = lama.dibayar - baru.dibayar
  const lewat = lewatPengembalianGanti(metode)!
  const t = transaksi({ gelas: [{ ...lama, digantiOleh: baru.id }, baru], metode, pengembalian: [kembali({ jenis: 'ganti', nominal: sel, lewat })] })
  // total transaksi tetap yang dibayar di awal
  t.total = 22_000
  t.bayar = { ...t.bayar, tunai: metode === 'tunai' ? 22_000 : 0, qris: metode === 'qris' ? 22_000 : 0 }
  return t
}

const laci = (t: Transaksi, kas: Kas[] = [], modal = 0) => rincianLaci({ id: 's1', modalAwal: modal }, [t], kas).seharusnya

describe('ganti menu dan batal (6.3, 6.4)', () => {
  it('Ganti menu, tunai: penjualan 20.000, tunai bersih 20.000, laci +20.000', () => {
    const t = gantiDua('tunai')
    expect([penjualan(t), tunaiBersih(t), laci(t)]).toEqual([20_000, 20_000, 20_000])
  })
  it('Ganti menu, QRIS: penjualan 20.000, QRIS 22.000, tunai bersih −2.000, laci −2.000', () => {
    const t = gantiDua('qris')
    expect([penjualan(t), qrisBersih(t), tunaiBersih(t), laci(t)]).toEqual([20_000, 22_000, -2_000, -2_000])
  })
  it('Ganti menu, aplikasi: 17.000 menjadi 14.500, penjualan 17.000, laci 0', () => {
    const lama = gelas('jus-mangga', {}, 'ojolA')
    const baru = buatPengganti(lama, 'jus-jeruk', 'ojolA', ['mangga'], 'g2')
    expect([lama.dibayar, baru.dibayar]).toEqual([17_000, 14_500])
    expect(lewatPengembalianGanti('aplikasi')).toBeNull()
    const t = transaksi({ gelas: [{ ...lama, digantiOleh: baru.id }, baru], kanal: 'ojolA', metode: 'aplikasi' })
    t.total = 17_000
    t.bayar.aplikasi = 17_000
    expect([penjualan(t), laci(t)]).toEqual([17_000, 0])
  })
  it('Ganti lalu batal, tunai dari laci: dikembalikan 20.000, penjualan 0, laci 0', () => {
    const t = gantiDua('tunai')
    const nominal = nominalBatal(t)
    expect(nominal).toBe(20_000)
    t.status = 'dibatalkan'
    t.pengembalian.push(kembali({ jenis: 'batal', nominal, lewat: 'laci' }))
    expect([penjualan(t), laci(t)]).toEqual([0, 0])
  })
  it('Batal, belum kembali: 27.000 tunai, penjualan 0, laci +27.000', () => {
    const t = transaksi({ gelas: [gelas('jus-mangga', { besar: true, topping: ['chia', 'selasih'] }), gelas('air-mineral')] })
    t.total = 27_000
    t.bayar.tunai = 27_000
    t.status = 'dibatalkan'
    t.pengembalian.push(kembali({ jenis: 'batal', nominal: 27_000, lewat: 'belum' }))
    expect([penjualan(t), laci(t)]).toEqual([0, 27_000])
  })
  it('Batal transaksi shift lama: laci shift ini −27.000, shift lama tidak berubah', () => {
    const t = transaksi({ gelas: [gelas('jus-jambu')], shiftId: 'lama' })
    t.total = 27_000
    t.bayar.tunai = 27_000
    t.status = 'dibatalkan'
    t.pengembalian.push(kembali({ jenis: 'batal', nominal: 27_000, lewat: 'laci', shiftId: 'baru' }))
    expect(rincianLaci({ id: 'baru', modalAwal: 0 }, [t], []).seharusnya).toBe(-27_000)
    expect(rincianLaci({ id: 'lama', modalAwal: 0 }, [t], []).seharusnya).toBe(27_000)
  })
  it('Tutup shift S15: seharusnya 915.000, selisih −3.000', () => {
    const t = transaksi({ gelas: [gelas('jus-jambu')] })
    t.bayar.tunai = 771_000
    t.pengembalian = [kembali({ jenis: 'batal', nominal: 27_000, lewat: 'laci' }), kembali({ jenis: 'ganti', nominal: 2_000, lewat: 'laci' })]
    const kas: Kas[] = [
      { id: 'k1', shiftId: 's1', tanggal: '2026-12-23', jenis: 'masuk', nominal: 50_000, keterangan: 'Tambah receh', pada: 0 },
      { id: 'k2', shiftId: 's1', tanggal: '2026-12-23', jenis: 'keluar', nominal: 77_000, keterangan: 'Es batu', pada: 0 },
      { id: 'k3', shiftId: 's1', tanggal: '2026-12-23', jenis: 'keluar', nominal: 10_000, keterangan: 'Salah', pada: 0, batal: { alasan: 'Salah catat', pada: 0 } },
    ]
    const r = rincianLaci({ id: 's1', modalAwal: 200_000 }, [t], kas)
    expect(r.totalKembali).toBe(29_000)
    expect(r.seharusnya).toBe(915_000)
    expect(selisih(912_000, r.seharusnya)).toBe(-3_000)
  })
})

describe('bahan habis (5.7)', () => {
  it('Mangga habis: 5 menu mati', () => {
    expect(mati(['mangga'])).toHaveLength(5)
    expect(dampak(['mangga']).judul).toBe('5 menu tidak bisa dipilih')
  })
  it('Yogurt habis: 6 smoothie mati, topping Yogurt hilang', () => {
    const m = mati(['yogurt'])
    expect(m).toHaveLength(6)
    expect(m.every((x) => x.kategori === 'smoothie')).toBe(true)
    expect(toppingTersedia(['yogurt']).map((t) => t.id)).not.toContain('yogurt')
  })
})

describe('nomor dan tanggal usaha (5.2)', () => {
  it('Shift kedua di tanggal sama melanjutkan, tanggal baru mulai 001', () => {
    const ada = [
      { tanggal: '2026-12-23', nomor: 1 },
      { tanggal: '2026-12-23', nomor: 24 },
      { tanggal: '2026-12-22', nomor: 70 },
    ]
    expect(nomorBerikutnya(ada, '2026-12-23')).toBe(25)
    expect(nomorBerikutnya(ada, '2026-12-24')).toBe(1)
  })
  it('Lewat tengah malam: bayar 00.10, shift dibuka kemarin, tanggal usaha kemarin dan nomor melanjutkan', () => {
    const shift = { tanggal: tanggalJakarta(epochJakarta('2026-12-23', 9, 58)) }
    const bayar = epochJakarta('2026-12-24', 0, 10)
    expect(tanggalJakarta(bayar)).toBe('2026-12-24')
    // transaksi memakai tanggal usaha shift, bukan tanggal jam bayar
    expect(shift.tanggal).toBe('2026-12-23')
    expect(nomorBerikutnya([{ tanggal: '2026-12-23', nomor: 71 }], shift.tanggal)).toBe(72)
  })
})
