'use client'
import { angka } from '@/lib/format'
import { cx } from '@/lib/cx'
import { namaBahan } from '@/content/menu'
import type { InfoGelas } from './usePesanan'
import { FotoGelas } from './GambarGelas'

/** Satu gelas = satu baris (PRD 5.3). Kustom biru tua, habis merah, gratis hijau. */
export function BarisGelas({ x, aktif, onPilih }: { x: InfoGelas; aktif: boolean; onPilih: () => void }) {
  return (
    <button
      type="button"
      onClick={onPilih}
      aria-current={aktif ? 'true' : undefined}
      className={cx('flex min-h-[66px] w-full shrink-0 animate-masuk items-center gap-3 rounded-tombol px-2.5 py-2 text-left', aktif ? 'bg-permukaan' : 'bg-transparent')}
    >
      <FotoGelas g={x.g} ukuran={46} />
      <span className="min-w-0 flex-1">
        <span className="block text-[17px] leading-5 font-bold">{x.judul}</span>
        {x.kustom && !x.habis && <span className="block text-[15px] leading-[19px] font-bold text-es-gelap">{x.kustom}</span>}
        {x.habis && <span className="block text-[15px] leading-[19px] font-bold text-batal">{namaBahan[x.habis]} habis, ganti menu</span>}
        {x.g.gratis && <span className="block text-[15px] leading-[19px] font-bold text-siap">Gratis dari stamp</span>}
      </span>
      <span className="text-[17px] font-bold">{angka(x.dibayar)}</span>
    </button>
  )
}
