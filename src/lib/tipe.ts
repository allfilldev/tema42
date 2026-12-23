/** Tipe data tersimpan (PRD 7.2). Semua uang bilangan bulat rupiah, waktu epoch ms. */
import type { BahanId, Tingkat } from '@/content/menu'
import type { KanalId } from '@/content/usaha'

export type { Tingkat, BahanId, KanalId }
export type StatusAntrian = 'menunggu' | 'diracik' | 'siap' | 'diambil'
export type MetodeBayar = 'tunai' | 'qris' | 'campur' | 'aplikasi'
export type LewatKembali = 'laci' | 'transfer' | 'belum' | 'aplikasi'

/** Pilihan gelas di keranjang, sebelum harga dihitung. */
export interface GelasDraf {
  id: string
  menu: string // slug atau 'racik'
  buah?: BahanId[]
  besar: boolean
  gula: Tingkat
  es: Tingkat
  topping: string[]
  catatan: string[]
  gratis: boolean
}

/** Gelas tersimpan di transaksi: salinan nama, harga, dan kustom. */
export interface Gelas extends GelasDraf {
  nama: string
  bahan: BahanId[]
  tambahan: boolean
  dasar: number
  harga: number
  dibayar: number
  selesai: boolean
  digantiOleh?: string
  menggantikan?: string
}

export interface Pengembalian {
  id: string
  jenis: 'ganti' | 'batal'
  nominal: number
  lewat: LewatKembali
  alasan: string
  shiftId: string
  pada: number
}

export interface Bayar {
  metode: MetodeBayar
  /** bagian tunai yang masuk laci (bukan uang yang diterima) */
  tunai: number
  qris: number
  aplikasi: number
  /** pecahan uang tunai yang diterima */
  uang: number[]
  kembalian: number
}

export interface Transaksi {
  id: string
  nomor: number
  tanggal: string // tanggal usaha, YYYY-MM-DD
  shiftId: string
  kasir: string
  nama: string
  kanal: KanalId
  nomorAplikasi?: string
  gelas: Gelas[]
  total: number
  bayar: Bayar
  pengembalian: Pengembalian[]
  stamp?: { hp: string; nama: string; masuk: number; pakai: boolean }
  status: 'lunas' | 'dibatalkan'
  batal?: { alasan: string; catatan?: string; pada: number }
  antrian: StatusAntrian
  dibayarPada: number
  diracikPada?: number
  dipanggilPada?: number
  diambilPada?: number
}

export interface Shift {
  id: string
  tanggal: string
  urutan: number
  kasir: string
  modalAwal: number
  dibukaPada: number
  ditutupPada?: number
  pecahan?: Record<string, number>
  dihitung?: number
  seharusnya?: number
  selisih?: number
  catatan?: string
}

export interface Kas {
  id: string
  shiftId: string
  tanggal: string
  jenis: 'masuk' | 'keluar'
  nominal: number
  keterangan: string
  pada: number
  batal?: { alasan: string; pada: number }
}

export interface KartuStamp {
  hp: string
  nama: string
  saldo: number
  dibuatPada: number
}

export interface BahanHabis {
  bahan: BahanId
  sejak: number
}

export interface Meta {
  kunci: string
  nilai: unknown
}
