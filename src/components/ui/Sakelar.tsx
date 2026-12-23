import { cx } from '@/lib/cx'

/** Sakelar nyala/mati dengan role="switch" (canvas Tuang-Info). */
export function Sakelar({ label, nyala, onUbah }: { label: string; nyala: boolean; onUbah: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-label={label}
      aria-checked={nyala}
      onClick={() => onUbah(!nyala)}
      className="h-12 w-16 shrink-0 bg-transparent py-1.5"
    >
      <span className={cx('block h-9 w-16 rounded-full p-1', nyala ? 'bg-tinta' : 'bg-tepi')}>
        <span
          className={cx('block size-7 rounded-full bg-white transition-transform duration-[140ms] ease-out', nyala && 'translate-x-7')}
        />
      </span>
    </button>
  )
}
