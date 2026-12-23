import { describe, expect, it } from 'vitest'
import { judulGelas, ringkasKustom, bahanGelas } from '@/lib/gelas'
import { daftarPengganti } from '@/lib/gantiMenu'
import { buatLaporan } from '@/lib/laporan'
import { stop } from '@/lib/bahan'
import { hpValid } from '@/lib/stamp'
import { totalPecahan } from '@/lib/shift'
import { rp } from '@/lib/format'
import { formatWaktuPanjang, epochJakarta } from '@/lib/waktu'
import { draf, gelas, transaksi } from './bantu'

describe('gelas', () => {
  it('hanya menulis yang beda dari biasanya', () => {
    expect(ringkasKustom(draf('jus-jambu', { gula: 'tanpa', es: 'sedikit' }))).toBe('tanpa gula, es sedikit')
    expect(ringkasKustom(draf('stroberi-pisang', { topping: ['chia'], catatan: ['es-dipisah'] }))).toBe('+ chia, es dipisah')
    expect(ringkasKustom(draf('jus-mangga'))).toBe('')
  })
  it('judul dan nama racik', () => {
    expect(judulGelas(draf('jus-mangga', { besar: true }))).toBe('Jus Mangga Besar')
    expect(judulGelas(draf('racik', {}, ['mangga', 'stroberi']))).toBe('Racik Mangga + Stroberi')
    expect(judulGelas(draf('air-mineral', { besar: true }))).toBe('Air Mineral')
  })
  it('topping Yogurt memakai bahan yogurt', () => {
    expect(bahanGelas(draf('jus-jambu', { topping: ['yogurt'] }))).toEqual(['jambu', 'yogurt'])
    expect(stop(draf('jus-jambu', { topping: ['yogurt'] }), ['yogurt'])).toEqual(['yogurt'])
  })
})

describe('ganti menu', () => {
  it('menawarkan menu yang tidak lebih mahal, urut termahal, tanpa Tambahan dan menu habis', () => {
    const lama = gelas('mangga-yogurt')
    const d = daftarPengganti(lama, 'ambil', ['mangga'])
    expect(d.length).toBeGreaterThan(0)
    expect(d.every((p) => p.gelas.harga <= 22_000)).toBe(true)
    expect(d.some((p) => p.gelas.bahan.includes('mangga'))).toBe(false)
    expect(d.some((p) => p.gelas.tambahan)).toBe(false)
    expect(d[0].gelas.harga).toBe(21_000)
    expect(d.map((p) => p.gelas.harga)).toEqual([...d.map((p) => p.gelas.harga)].sort((a, b) => b - a))
  })
  it('topping yang habis dilepas sebelum harga dibandingkan', () => {
    const lama = gelas('jus-mangga', { topping: ['yogurt'] })
    const d = daftarPengganti(lama, 'ambil', ['mangga', 'yogurt'])
    expect(d.every((p) => !p.gelas.topping.includes('yogurt'))).toBe(true)
  })
  it('gelas gratis tetap gratis dengan harga menu baru', () => {
    const lama = gelas('jus-mangga', { gratis: true, besar: true })
    const d = daftarPengganti(lama, 'ambil', ['mangga'])
    expect(d.every((p) => p.gelas.gratis && p.gelas.dibayar === 5_000)).toBe(true)
  })
})

describe('laporan', () => {
  it('batal keluar dari penjualan dan cara bayar', () => {
    const a = transaksi({ gelas: [gelas('jus-jambu'), gelas('air-mineral')], metode: 'qris' })
    const b = transaksi({ gelas: [gelas('jus-alpukat', { besar: true })] })
    const c = transaksi({ gelas: [gelas('jus-jeruk')], status: 'dibatalkan' })
    const l = buatLaporan([a, b, c], { per: 'jam' })
    expect(l.penjualan).toBe(16_000 + 20_000)
    expect(l.transaksi).toBe(2)
    expect([l.reguler, l.besar, l.tambahan]).toEqual([1, 1, 1])
    expect(l.bayar).toEqual({ tunai: 20_000, qris: 16_000, aplikasi: 0 })
    expect(l.dibatalkan).toEqual({ jumlah: 1, nominal: 12_000 })
    expect(l.palingRamai?.kunci).toBe('10')
  })
})

describe('format dan lain-lain', () => {
  it('rupiah dan minus', () => {
    expect(rp(1_988_000)).toBe('Rp1.988.000')
    expect(rp(-3_000)).toBe('−Rp3.000')
  })
  it('nomor HP stamp', () => {
    expect(hpValid('081200000000')).toBe(true)
    expect(hpValid('0812345')).toBe(false)
    expect(hpValid('6281200000000')).toBe(false)
  })
  it('hitung pecahan dengan koin', () => {
    expect(totalPecahan({ '100000': 4, '50000': 5, '20000': 7, '10000': 7, '5000': 6, '2000': 8, '1000': 4, koin: 2 })).toBe(912_000)
  })
  it('waktu Jakarta', () => {
    expect(formatWaktuPanjang(epochJakarta('2026-12-23', 9, 52))).toBe('Rabu, 23 Desember 2026, 09.52')
  })
})
