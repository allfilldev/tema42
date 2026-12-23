/** Ikon garis 24 × 24 dari canvas. Semua dekoratif (aria-hidden); tombol ikon wajib punya aria-label. */
import type { SVGProps } from 'react'

const PATH = {
  ganda: <><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V5h10" /></>,
  hapus: <path d="M4 7h16M10 11v6M14 11v6M5 7l1 13h12l1-13M9 7V4h6v3" />,
  tutup: <path d="M6 6l12 12M18 6L6 18" />,
  kembali: <path d="M15 5l-7 7 7 7" />,
  centang: <path d="M5 12l5 5 9-10" />,
  cetak: <path d="M7 9V4h10v5M7 17H4v-7h16v7h-3M7 14h10v6H7z" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  kunci: <><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></>,
  jam: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  peringatan: <path d="M12 4l9 16H3zM12 10v4M12 17v.01" />,
} as const

export type NamaIkon = keyof typeof PATH

export function Ikon({ nama, ukuran = 20, ...p }: { nama: NamaIkon; ukuran?: number } & SVGProps<SVGSVGElement>) {
  return (
    <svg aria-hidden="true" width={ukuran} height={ukuran} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="block shrink-0" {...p}>
      {PATH[nama]}
    </svg>
  )
}
