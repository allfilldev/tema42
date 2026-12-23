import type { ReactNode } from 'react'
import { cx } from '@/lib/cx'

/** Pita pengingat lebar penuh. `ingat` kuning, `batal` merah (mode tanpa simpan). */
export function Pita({ jenis = 'ingat', children, aksi, className }: { jenis?: 'ingat' | 'batal'; children: ReactNode; aksi?: ReactNode; className?: string }) {
  return (
    <div
      role="status"
      className={cx(
        'flex min-h-12 items-center gap-4 px-5 py-1.5 text-[17px] font-semibold',
        jenis === 'ingat' ? 'bg-ingat-latar text-ingat' : 'bg-batal text-white',
        className,
      )}
    >
      <span className="flex-1">{children}</span>
      {aksi}
    </div>
  )
}
