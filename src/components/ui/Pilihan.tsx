import type { ComponentProps } from 'react'
import { cx } from '@/lib/cx'

/**
 * Tombol pilihan kustom gelas (PRD 5.3). Aktif + bawaan = abu, aktif + diubah = biru es,
 * tidak aktif = garis. Status juga lewat aria-pressed, bukan hanya warna.
 */
export function Pilihan({
  aktif,
  bawaan = false,
  sub,
  className,
  children,
  ...p
}: { aktif: boolean; bawaan?: boolean; sub?: string } & ComponentProps<'button'>) {
  return (
    <button
      type="button"
      aria-pressed={aktif}
      className={cx(
        'flex h-13 min-w-0 flex-1 basis-0 flex-col items-center justify-center rounded-tombol border-[1.5px] px-1 text-[15px] leading-[17px] font-semibold',
        aktif ? (bawaan ? 'border-bawaan bg-bawaan' : 'border-es bg-es') : 'border-tepi bg-white',
        'disabled:opacity-40',
        className,
      )}
      {...p}
    >
      {children}
      {sub && <span className="block text-sm font-medium">{sub}</span>}
    </button>
  )
}
