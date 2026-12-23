/**
 * Sesi akun di sessionStorage, jadi tab baru selalu terkunci (PRD 4.4).
 * Role tidak dipercaya dari sesi: penjaga rute membaca role dari akun di database (useAkunMasuk).
 */
import type { Akun, Role } from './tipe'

const SESI = 'braga-sesi'
const GAGAL = 'braga-gagal-pin'
/** Dikirim di window setiap sesi berubah, untuk useSesi. */
export const EVENT_SESI = 'braga-sesi'

export interface Sesi {
  akunId: string
  nama: string
  role: Role
}

let cache: { mentah: string | null; sesi: Sesi | null } = { mentah: null, sesi: null }

export function sesi(): Sesi | null {
  try {
    const mentah = sessionStorage.getItem(SESI)
    if (mentah !== cache.mentah) {
      const s = mentah ? (JSON.parse(mentah) as Partial<Sesi>) : null
      cache = { mentah, sesi: s?.akunId && s.nama && (s.role === 'kasir' || s.role === 'owner') ? (s as Sesi) : null }
    }
    return cache.sesi
  } catch {
    return null
  }
}

export const terkunci = () => !sesi()

export function masukSesi(a: Pick<Akun, 'id' | 'nama' | 'role'>) {
  try {
    sessionStorage.setItem(SESI, JSON.stringify({ akunId: a.id, nama: a.nama, role: a.role }))
  } catch {}
  window.dispatchEvent(new Event(EVENT_SESI))
}

export function kunciLayar() {
  try {
    sessionStorage.removeItem(SESI)
  } catch {}
  window.dispatchEvent(new Event(EVENT_SESI))
}

export interface GagalPin {
  jumlah: number
  jedaSampai: number
}

export function bacaGagal(): GagalPin {
  try {
    return { jumlah: 0, jedaSampai: 0, ...JSON.parse(sessionStorage.getItem(GAGAL) ?? '{}') }
  } catch {
    return { jumlah: 0, jedaSampai: 0 }
  }
}

export function tulisGagal(g: GagalPin) {
  try {
    sessionStorage.setItem(GAGAL, JSON.stringify(g))
  } catch {}
}

/** Salah 3 kali: keypad mati 30 detik (PRD 5.1). */
export const MAKS_SALAH = 3
export const JEDA_MS = 30_000
