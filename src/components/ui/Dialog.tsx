'use client'
import type { ReactNode } from 'react'
import { cx } from '@/lib/cx'
import { Lapisan } from './Lapisan'

/** Dialog tengah untuk tablet (radius 16, PRD 9). */
export function Dialog({ label, judul, keterangan, onTutup, children, className }: {
  label?: string
  judul?: ReactNode
  keterangan?: ReactNode
  onTutup: () => void
  children: ReactNode
  className?: string
}) {
  return (
    <Lapisan posisi="tengah" label={label ?? (typeof judul === 'string' ? judul : 'Dialog')} onTutup={onTutup} panelClassName={cx('gap-[18px]', className)}>
      {(judul || keterangan) && (
        <div>
          {judul && <h2 className="text-[28px] leading-[34px] font-extrabold">{judul}</h2>}
          {keterangan && <div className="text-base leading-[22px] text-teks-kedua">{keterangan}</div>}
        </div>
      )}
      {children}
    </Lapisan>
  )
}
