import { cx } from '@/lib/cx'

const TOMBOL = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'Hapus'] as const
export type TombolKeypad = Exclude<(typeof TOMBOL)[number], ''> | '000'

/** Keypad angka. `latar="abu"` untuk keypad di panel abu (tombol putih), selain itu tombol abu. */
export function Keypad({
  onTekan,
  latar = 'putih',
  tinggi = 'h-17',
  className,
  kiriBawah,
}: {
  onTekan: (k: TombolKeypad) => void
  latar?: 'putih' | 'abu'
  tinggi?: string
  className?: string
  /** Isi sel kiri bawah, misalnya "000". Kosong bila tidak diisi. */
  kiriBawah?: string
}) {
  return (
    <div className={cx('grid grid-cols-3 gap-2.5', className)}>
      {TOMBOL.map((k, i) => {
        const label = k === '' ? kiriBawah : k
        if (!label) return <span key={i} />
        return (
          <button
            key={i}
            type="button"
            onClick={() => onTekan(label as TombolKeypad)}
            aria-label={label === 'Hapus' ? 'Hapus satu angka' : undefined}
            className={cx(
              'w-full rounded-tombol text-[28px] font-bold active:bg-bawaan',
              latar === 'abu' ? 'bg-white' : 'bg-permukaan',
              tinggi,
            )}
          >
            {label}
          </button>
        )
      })}
    </div>
  )
}
