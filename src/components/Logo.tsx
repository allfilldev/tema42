import { cx } from '@/lib/cx'

/** Logo All Fill Dev satu warna lewat mask (PRD 11). Bawaan warna tinta seperti di canvas Login. */
export function Logo({ className, warna = 'tinta' }: { className?: string; warna?: 'tinta' | 'logo' | 'terang' }) {
  return (
    <div
      role="img"
      aria-label="All Fill Dev"
      className={cx('logo-mask shrink-0', { tinta: 'bg-tinta', logo: 'bg-logo', terang: 'bg-logo-light' }[warna], className)}
    />
  )
}
