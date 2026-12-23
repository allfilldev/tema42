'use client'
import { create } from 'zustand'

export interface IsiToast {
  id: number
  pesan: string
  aksi?: { label: string; jalankan: () => void }
}

export type StatusSimpan = 'memeriksa' | 'ok' | 'diblokir' | 'tanpaSimpan'
export type DialogGlobal = 'bahanHabis' | 'menuHP' | null

interface UiState {
  toast: IsiToast | null
  tampilkanToast: (pesan: string, aksi?: IsiToast['aksi'], durasiMs?: number) => void
  tutupToast: () => void
  statusSimpan: StatusSimpan
  setStatusSimpan: (s: StatusSimpan) => void
  dialog: DialogGlobal
  bukaDialog: (d: DialogGlobal) => void
  /** Kunci otomatis dijeda di layar Bayar dan saat nomor besar tampil (PRD 5.15). */
  jedaKunci: number
  tambahJedaKunci: (n: 1 | -1) => void
  /** Nomor besar di layar kasir saat Panggil, tampil 5 detik (PRD 5.11). */
  panggilan: { nomor: number; nama: string; id: number } | null
  tampilkanPanggilan: (nomor: number, nama: string) => void
  tutupPanggilan: () => void
  /** Data yang belum tersimpan karena penyimpanan penuh (PRD 5.16). */
  tertahan: { label: string } | null
  setTertahan: (t: { label: string } | null) => void
  /** Cadangan sudah diunduh di sesi ini: syarat "Hapus data lebih dari 90 hari". */
  cadanganDiunduh: boolean
  setCadanganDiunduh: (v: boolean) => void
}

let timer: ReturnType<typeof setTimeout> | undefined
let timerPanggil: ReturnType<typeof setTimeout> | undefined
let urut = 0

export const useUi = create<UiState>((set) => ({
  toast: null,
  tampilkanToast: (pesan, aksi, durasiMs = 4000) => {
    clearTimeout(timer)
    set({ toast: { id: ++urut, pesan, aksi } })
    timer = setTimeout(() => set({ toast: null }), durasiMs)
  },
  tutupToast: () => {
    clearTimeout(timer)
    set({ toast: null })
  },
  statusSimpan: 'memeriksa',
  setStatusSimpan: (statusSimpan) => set({ statusSimpan }),
  dialog: null,
  bukaDialog: (dialog) => set({ dialog }),
  jedaKunci: 0,
  tambahJedaKunci: (n) => set((s) => ({ jedaKunci: Math.max(0, s.jedaKunci + n) })),
  panggilan: null,
  tampilkanPanggilan: (nomor, nama) => {
    clearTimeout(timerPanggil)
    set({ panggilan: { nomor, nama, id: ++urut } })
    timerPanggil = setTimeout(() => set({ panggilan: null }), 5_000)
  },
  tutupPanggilan: () => {
    clearTimeout(timerPanggil)
    set({ panggilan: null })
  },
  tertahan: null,
  setTertahan: (tertahan) => set({ tertahan }),
  cadanganDiunduh: false,
  setCadanganDiunduh: (cadanganDiunduh) => set({ cadanganDiunduh }),
}))

/** Tampilkan pesan error dari aksi sebagai toast. */
export function toastGagal(e: unknown) {
  const pesan = e instanceof Error && e.name === 'AksiGagal' ? e.message : 'Gagal menyimpan. Coba lagi.'
  if (!(e instanceof Error && e.name === 'AksiGagal')) console.error(e)
  useUi.getState().tampilkanToast(pesan)
}
