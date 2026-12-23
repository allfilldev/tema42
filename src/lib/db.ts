/** Skema Dexie (PRD 7.3). Instance bisa diganti ke fake-indexeddb untuk mode tanpa simpan dan uji. */
import Dexie, { type EntityTable } from 'dexie'
import type { BahanHabis, KartuStamp, Kas, Meta, Shift, Transaksi } from './tipe'

export type BragaDB = Dexie & {
  shift: EntityTable<Shift, 'id'>
  transaksi: EntityTable<Transaksi, 'id'>
  kas: EntityTable<Kas, 'id'>
  stamp: EntityTable<KartuStamp, 'hp'>
  bahanHabis: EntityTable<BahanHabis, 'bahan'>
  meta: EntityTable<Meta, 'kunci'>
}

export const NAMA_DB = 'braga-juice'
export const VERSI_DATA = 1

export function buatDb(opsi?: ConstructorParameters<typeof Dexie>[1]): BragaDB {
  const d = new Dexie(NAMA_DB, opsi) as BragaDB
  // Perubahan skema berikutnya wajib lewat db.version(n).upgrade() (PRD 13).
  d.version(1).stores({
    shift: '&id, tanggal, dibukaPada',
    transaksi: '&id, &[tanggal+nomor], tanggal, shiftId, antrian, dibayarPada',
    kas: '&id, tanggal, shiftId',
    stamp: '&hp',
    bahanHabis: '&bahan',
    meta: '&kunci', // dibuka, pengaturan, draft, terakhirCadang
  })
  return d
}

let instance: BragaDB | null = null

export function db(): BragaDB {
  if (!instance) instance = buatDb()
  return instance
}

export function gantiDb(d: BragaDB) {
  if (instance && instance !== d) instance.close()
  instance = d
}

export const TABEL = ['shift', 'transaksi', 'kas', 'stamp', 'bahanHabis', 'meta'] as const
export type NamaTabel = (typeof TABEL)[number]
