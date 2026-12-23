'use client'
/**
 * BroadcastChannel "braga-antrian" (PRD 4.2, 5.12). Hanya kejadian: panggil, sinyal hidup, tutup.
 * IndexedDB tetap satu-satunya sumber data; bila pesan hilang, /antrian tetap benar setelah dimuat ulang.
 */
import { create } from 'zustand'

export const NAMA_SALURAN = 'braga-antrian'
export const INTERVAL_HIDUP = 2_000
export const BATAS_PUTUS = 10_000

export type Pesan =
  | { jenis: 'panggil'; id: string; nomor: number; nama: string; pada: number }
  | { jenis: 'hidup'; dari: 'kasir' | 'layar'; shiftId?: string }
  | { jenis: 'tutup'; dari: 'layar' }

let saluran: BroadcastChannel | null = null
function buka(): BroadcastChannel | null {
  if (typeof BroadcastChannel === 'undefined') return null
  if (!saluran) saluran = new BroadcastChannel(NAMA_SALURAN)
  return saluran
}

export function kirim(p: Pesan) {
  try {
    buka()?.postMessage(p)
  } catch {
    // saluran tertutup; data tetap ada di IndexedDB
  }
}

export function dengar(f: (p: Pesan) => void): () => void {
  const s = buka()
  if (!s) return () => {}
  const h = (e: MessageEvent<Pesan>) => f(e.data)
  s.addEventListener('message', h)
  return () => s.removeEventListener('message', h)
}

/** Status layar pembeli dilihat dari jendela kasir. */
export type StatusLayar = 'tidakPernah' | 'tersambung' | 'terputus'

interface SaluranState {
  status: StatusLayar
  /** shift saat layar pembeli pernah tersambung */
  shiftTersambung?: string
  terakhir: number
  setHidup: (shiftId: string | undefined) => void
  setStatus: (s: StatusLayar) => void
  geserBatas: (t: number) => void
}

export const useSaluran = create<SaluranState>((set) => ({
  status: 'tidakPernah',
  terakhir: 0,
  setHidup: (shiftId) => set({ status: 'tersambung', shiftTersambung: shiftId, terakhir: Date.now() }),
  setStatus: (status) => set({ status }),
  geserBatas: (t) => set((s) => ({ terakhir: Math.max(s.terakhir, t) })),
}))
