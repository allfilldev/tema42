/** Data meta: sudah dibuka, pengaturan, draft keranjang, cadangan terakhir. */
import { db } from '../db'
import type { GelasDraf, KanalId } from '../tipe'

export interface Pengaturan {
  cetakStiker: boolean
  cetakStruk: boolean
  bunyi: boolean
  tampilNama: boolean
  kunciOtomatis: boolean
}

export const PENGATURAN_BAWAAN: Pengaturan = { cetakStiker: true, cetakStruk: false, bunyi: true, tampilNama: true, kunciOtomatis: true }

export interface StampKeranjang {
  hp: string
  nama: string
  saldo: number
  baru: boolean
}

export interface Draft {
  gelas: GelasDraf[]
  aktif: number
  nama: string
  kanal: KanalId
  nomorAplikasi: string
  stamp?: StampKeranjang
}

export async function bacaMeta<T>(kunci: string): Promise<T | undefined> {
  return (await db().meta.get(kunci))?.nilai as T | undefined
}

export async function tulisMeta(kunci: string, nilai: unknown) {
  await db().meta.put({ kunci, nilai })
}

export async function bacaPengaturan(): Promise<Pengaturan> {
  return { ...PENGATURAN_BAWAAN, ...((await bacaMeta<Partial<Pengaturan>>('pengaturan')) ?? {}) }
}

export async function ubahPengaturan(ubah: Partial<Pengaturan>) {
  await db().transaction('rw', db().meta, async () => {
    const lama = (await bacaMeta<Partial<Pengaturan>>('pengaturan')) ?? {}
    await tulisMeta('pengaturan', { ...PENGATURAN_BAWAAN, ...lama, ...ubah })
  })
}

/** Keranjang disalin ke meta.draft setiap berubah (PRD 5.3). Kegagalan tidak menghentikan kasir. */
export async function simpanDraft(d: Draft | null) {
  try {
    if (!d || !d.gelas.length) await db().meta.delete('draft')
    else await db().meta.put({ kunci: 'draft', nilai: d })
  } catch {
    // draft hanya cadangan keranjang
  }
}

export const bacaDraft = () => bacaMeta<Draft>('draft')

export async function sudahDibuka(): Promise<boolean> {
  return (await bacaMeta<boolean>('dibuka')) === true
}

/** "Mulai kosong": hanya menandai sudah pernah dibuka. */
export async function mulaiKosong() {
  await tulisMeta('dibuka', true)
}
