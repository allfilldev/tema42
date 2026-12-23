/** Status kunci layar di sessionStorage, jadi tab baru selalu terkunci (PRD 4.4). */
const KUNCI = 'braga-terkunci'
const GAGAL = 'braga-gagal-pin'

export function terkunci(): boolean {
  try {
    return sessionStorage.getItem(KUNCI) !== '0'
  } catch {
    return true
  }
}

export function bukaKunci() {
  try {
    sessionStorage.setItem(KUNCI, '0')
  } catch {}
}

export function kunciLayar() {
  try {
    sessionStorage.setItem(KUNCI, '1')
  } catch {}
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
