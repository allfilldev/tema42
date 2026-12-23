import type { TombolKeypad } from '@/components/ui/Keypad'

/** Ketik nominal di keypad: angka ditambahkan di kanan, Hapus membuang satu digit (canvas `ket`). */
export function ketikNominal(v: number, k: TombolKeypad, maks = 99_999_999): number {
  if (k === 'Hapus') return Math.floor(v / 10)
  return Math.min(maks, Number(String(v) + k))
}
