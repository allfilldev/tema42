import { nomor as fmtNomor } from '@/lib/format'
import { judulGelas, ringkasKustom } from '@/lib/gelas'
import type { Gelas } from '@/lib/tipe'

/** Pratinjau stiker 40 × 30 mm di layar, 240 × 180 px (canvas Tuang-Selesai). Hitam putih, tanpa gambar. */
export function PratinjauStiker({ nomor, label, g, ke, dari }: { nomor: number; label: string; g: Gelas; ke: number; dari: number }) {
  return (
    <div className="flex h-[180px] w-[240px] shrink-0 flex-col rounded-[4px] border border-tepi-stiker bg-white px-3.5 py-3 text-black">
      <div className="flex items-center justify-between">
        <span className="text-[46px] leading-[46px] font-black">{fmtNomor(nomor)}</span>
        <span className="text-base">
          {ke} dari {dari}
        </span>
      </div>
      <div className="truncate text-lg leading-6 font-semibold">{label}</div>
      <div className="flex-1" />
      <div className="truncate text-xl leading-[22px] font-extrabold">{g.menu === 'racik' ? judulGelas(g).replace(/^Racik /, 'RACIK: ') : judulGelas(g)}</div>
      <div className="min-h-[21px] text-lg leading-[21px] font-extrabold uppercase">{ringkasKustom(g)}</div>
    </div>
  )
}
