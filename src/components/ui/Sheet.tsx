'use client'
import type { ReactNode } from 'react'
import { cx } from '@/lib/cx'
import { Lapisan } from './Lapisan'

/** Sheet dari bawah untuk HP (PRD 8.2, naik 180 ms). */
export function Sheet({ label, onTutup, children, className, tinggi = 'max-h-[88%]' }: {
  label: string
  onTutup: () => void
  children: ReactNode
  className?: string
  tinggi?: string
}) {
  return (
    <Lapisan posisi="bawah" label={label} onTutup={onTutup} panelClassName={cx('gap-3', tinggi, className)}>
      {children}
    </Lapisan>
  )
}
