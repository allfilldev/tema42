/** Kartu stamp: beli 9 gratis 1 (PRD 6.5, 5.6). */
import { usaha, type KanalId } from '@/content/usaha'

const TARGET = usaha.stamp.target

/** Nomor HP valid: 10 sampai 13 digit, diawali 08. */
export const hpValid = (hp: string) => /^08\d{8,11}$/.test(hp)

/** Stamp masuk = gelas bukan Tambahan dan bukan gratis. 0 untuk kanal ojol. */
export function stampMasuk(gelas: readonly { tambahan: boolean; gratis: boolean }[], kanal: KanalId): number {
  if (kanal !== 'ambil') return 0
  return gelas.filter((g) => !g.tambahan && !g.gratis).length
}

export const bisaGratis = (saldo: number) => saldo >= TARGET

export const saldoBaru = (saldo: number, adaGratis: boolean, masuk: number) => saldo - (adaGratis ? TARGET : 0) + masuk

/** Saldo setelah transaksi dibatalkan: stamp masuk ditarik, gratis dikembalikan. */
export const saldoSaatDibatal = (saldo: number, adaGratis: boolean, masuk: number) => Math.max(0, saldo - masuk + (adaGratis ? TARGET : 0))
