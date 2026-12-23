/** Pembayaran (PRD 6.2, 5.9): bagian tunai, kembalian, tombol uang. */
import type { MetodeBayar } from './tipe'

/** Bagian tagihan yang dibayar tunai dan masuk laci. */
export function bagianTunai(metode: MetodeBayar, total: number, bagianQris = 0): number {
  switch (metode) {
    case 'tunai':
      return total
    case 'campur':
      return total - bagianQris
    case 'qris':
    case 'aplikasi':
      return 0
  }
}

export function bagianQris(metode: MetodeBayar, total: number, qrisCampur = 0): number {
  return metode === 'qris' ? total : metode === 'campur' ? qrisCampur : 0
}

/** Bagian QRIS pada campur: minimal 1 dan kurang dari total. */
export const qrisCampurValid = (qris: number, total: number) => Number.isInteger(qris) && qris >= 1 && qris < total

export const diterima = (uang: readonly number[]) => uang.reduce((a, b) => a + b, 0)
export const kembalian = (uang: readonly number[], tunai: number) => Math.max(0, diterima(uang) - tunai)
export const kurang = (uang: readonly number[], tunai: number) => Math.max(0, tunai - diterima(uang))
export const bisaSelesai = (uang: readonly number[], tunai: number) => diterima(uang) >= tunai

/** Tombol uang cepat selalu menambah. */
export const tambahUang = (uang: readonly number[], nominal: number) => [...uang, nominal]
/** Uang pas mengisi tepat sejumlah tagihan. */
export const uangPas = (tunai: number) => (tunai > 0 ? [tunai] : [])
