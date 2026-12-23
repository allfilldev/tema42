import { cx } from '@/lib/cx'

/** Segmen pilihan tunggal (kanal, kategori HP, cara bayar). Terpilih = tinta (PRD 9). */
export function Segmen<T extends string>({
  label,
  pilihan,
  nilai,
  onPilih,
  className,
  tombolClassName,
}: {
  label: string
  pilihan: readonly { id: T; nama: string }[]
  nilai: T
  onPilih: (id: T) => void
  className?: string
  tombolClassName?: string
}) {
  return (
    <div role="group" aria-label={label} className={cx('flex gap-1.5', className)}>
      {pilihan.map((o) => {
        const on = o.id === nilai
        return (
          <button
            key={o.id}
            type="button"
            aria-pressed={on}
            onClick={() => onPilih(o.id)}
            className={cx(
              'h-12 flex-1 rounded-tombol border-[1.5px] text-base font-bold',
              on ? 'border-tinta bg-tinta text-white' : 'border-tepi bg-white text-tinta',
              tombolClassName,
            )}
          >
            {o.nama}
          </button>
        )
      })}
    </div>
  )
}
