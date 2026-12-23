import Link from 'next/link'
import type { ComponentProps, ReactNode } from 'react'
import { cx } from '@/lib/cx'

export type VarianTombol = 'utama' | 'garis' | 'batal' | 'gelap' | 'teks'
export type UkuranTombol = 'md' | 'lg' | 'xl' | 'besar'

const varian: Record<VarianTombol, string> = {
  utama: 'bg-es text-tinta active:bg-es-tekan',
  garis: 'bg-white text-tinta border-[1.5px] border-tepi active:bg-permukaan',
  // Batal selalu tombol garis dengan teks (PRD 9)
  batal: 'bg-white text-batal border-[1.5px] border-batal active:bg-permukaan',
  gelap: 'bg-tinta text-white',
  teks: 'bg-transparent text-es-gelap px-0',
}

const ukuran: Record<UkuranTombol, string> = {
  md: 'h-12 text-base', // 48
  lg: 'h-14 text-[17px]', // 56
  xl: 'h-16 text-xl', // 64
  besar: 'h-19 text-[26px] font-extrabold', // 76, Bayar
}

const nonaktif = 'disabled:bg-bawaan disabled:text-teks-kedua disabled:border-0 aria-disabled:bg-bawaan aria-disabled:text-teks-kedua aria-disabled:border-0'

export function kelasTombol(v: VarianTombol = 'garis', u: UkuranTombol = 'md', className?: string) {
  return cx(
    'inline-flex shrink-0 items-center justify-center gap-2 rounded-tombol px-[18px] font-bold whitespace-nowrap select-none',
    varian[v],
    ukuran[u],
    nonaktif,
    className,
  )
}

type Umum = { varian?: VarianTombol; ukuran?: UkuranTombol; ikon?: ReactNode }

export function Tombol({ varian: v, ukuran: u, ikon, className, children, type = 'button', ...p }: Umum & ComponentProps<'button'>) {
  return (
    <button type={type} className={kelasTombol(v, u, className)} {...p}>
      {ikon}
      {children}
    </button>
  )
}

export function TautanTombol({ varian: v, ukuran: u, ikon, className, children, ...p }: Umum & ComponentProps<typeof Link>) {
  return (
    <Link className={kelasTombol(v, u, cx('no-underline', v !== 'teks' && 'text-tinta', className))} {...p}>
      {ikon}
      {children}
    </Link>
  )
}
