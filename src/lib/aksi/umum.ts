/** Dasar semua aksi: satu aksi = satu transaksi Dexie (PRD 4.2). Komponen tidak menulis ke Dexie langsung. */
import { db, type BragaDB } from '../db'
import type { Shift } from '../tipe'

/** Kegagalan yang pesannya boleh ditampilkan ke kasir. */
export class AksiGagal extends Error {
  constructor(pesan: string) {
    super(pesan)
    this.name = 'AksiGagal'
  }
}

/** Waktu sekarang; bisa diganti di uji. */
export let sekarang = () => Date.now()
export function aturJam(f: () => number) {
  sekarang = f
}

export async function shiftTerbukaDi(d: BragaDB): Promise<Shift | undefined> {
  // Shift terbuka = tanpa ditutupPada. Jumlah shift kecil, jadi cukup dibaca semua.
  return (await d.shift.toArray()).find((s) => s.ditutupPada === undefined)
}

export async function shiftTerbuka(): Promise<Shift | undefined> {
  return shiftTerbukaDi(db())
}

export async function wajibShift(d: BragaDB): Promise<Shift> {
  const s = await shiftTerbukaDi(d)
  if (!s) throw new AksiGagal('Belum ada shift terbuka.')
  return s
}
