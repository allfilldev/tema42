'use client'
import { daftarCatatan, ukuranBesar } from '@/lib/katalog'
import type { Tingkat } from '@/lib/tipe'
import { toppingTersedia } from '@/lib/bahan'
import { angka } from '@/lib/format'
import { Pilihan } from '@/components/ui/Pilihan'
import type { BahanId, GelasDraf } from '@/lib/tipe'
import { useKeranjang } from '@/store/keranjang'

const GULA: { id: Tingkat; nama: string }[] = [
  { id: 'normal', nama: 'Gula normal' },
  { id: 'sedikit', nama: 'Gula sedikit' },
  { id: 'tanpa', nama: 'Tanpa gula' },
]
const ES: { id: Tingkat; nama: string }[] = [
  { id: 'normal', nama: 'Es normal' },
  { id: 'sedikit', nama: 'Es sedikit' },
  { id: 'tanpa', nama: 'Tanpa es' },
]

/**
 * Pilihan kustom gelas aktif. Setiap ketukan langsung tersimpan (PRD 5.3).
 * `tata` 'tablet' = dua baris seperti canvas, 'hp' = satu grup per baris.
 */
export function PilihanKustom({ g, habis, tata }: { g: GelasDraf; habis: readonly BahanId[]; tata: 'tablet' | 'hp' }) {
  const { ubah, togel } = useKeranjang.getState()
  const ukuran = (
    <div role="group" aria-label="Ukuran" className={tata === 'tablet' ? 'flex min-w-0 flex-[2_1_0] gap-1.5' : 'flex gap-1.5'}>
      <Pilihan aktif={!g.besar} bawaan onClick={() => ubah({ besar: false })}>
        Reguler
      </Pilihan>
      <Pilihan aktif={g.besar} sub={`+${angka(ukuranBesar())}`} onClick={() => ubah({ besar: true })}>
        Besar
      </Pilihan>
    </div>
  )
  const tingkat = (label: string, bidang: 'gula' | 'es', xs: typeof GULA) => (
    <div role="group" aria-label={label} className={tata === 'tablet' ? 'flex min-w-0 flex-[3_1_0] gap-1.5' : 'flex gap-1.5'}>
      {xs.map((o) => (
        <Pilihan key={o.id} aktif={g[bidang] === o.id} bawaan={o.id === 'normal'} onClick={() => ubah({ [bidang]: o.id })}>
          {o.nama}
        </Pilihan>
      ))}
    </div>
  )
  const topping = toppingTersedia(habis).map((t) => (
    <Pilihan key={t.id} aktif={g.topping.includes(t.id)} sub={`+${angka(t.harga)}`} onClick={() => togel('topping', t.id)} className={tata === 'hp' ? 'flex-none' : ''}>
      {t.nama}
    </Pilihan>
  ))
  const catatan = daftarCatatan().map((c) => (
    <Pilihan key={c.id} aktif={g.catatan.includes(c.id)} onClick={() => togel('catatan', c.id)}>
      {c.nama}
    </Pilihan>
  ))

  if (tata === 'tablet')
    return (
      <>
        <div className="flex gap-[18px]">
          {ukuran}
          {tingkat('Gula', 'gula', GULA)}
          {tingkat('Es', 'es', ES)}
        </div>
        <div className="flex gap-1.5">
          <div role="group" aria-label="Topping" className="contents">
            {topping}
          </div>
          <div className="w-3 shrink-0" />
          <div role="group" aria-label="Catatan" className="contents">
            {catatan}
          </div>
        </div>
      </>
    )
  return (
    <>
      {ukuran}
      {tingkat('Gula', 'gula', GULA)}
      {tingkat('Es', 'es', ES)}
      <div role="group" aria-label="Topping" className="grid grid-cols-3 gap-1.5">
        {topping}
      </div>
      <div role="group" aria-label="Catatan" className="flex gap-1.5">
        {catatan}
      </div>
    </>
  )
}
