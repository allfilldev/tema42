'use client'
import Image from 'next/image'
import { useState } from 'react'
import { BAHAN, fotoBahan, namaBahan, warnaBahan, type BahanId } from '@/content/menu'
import { teks } from '@/content/teks'
import { dampak } from '@/lib/bahan'
import { simpanBahan } from '@/lib/aksi'
import { useBahanHabis, useTablet } from '@/lib/hooks'
import { cx } from '@/lib/cx'
import { toastGagal, useUi } from '@/store/ui'
import { Ikon } from '@/components/Ikon'
import { Dialog } from '@/components/ui/Dialog'
import { Lapisan } from '@/components/ui/Lapisan'
import { Tombol } from '@/components/ui/Tombol'

/** Tandai bahan habis (PRD 5.7). Sebelum disimpan tampil dampaknya. Tablet: dialog. HP: layar penuh. */
function IsiBahanHabis({ awal, onTutup, tablet }: { awal: BahanId[]; onTutup: () => void; tablet: boolean }) {
  const [draf, setDraf] = useState<BahanId[]>(awal)
  const [sibuk, setSibuk] = useState(false)
  const d = dampak(draf)
  const simpan = async () => {
    setSibuk(true)
    try {
      await simpanBahan(draf)
      onTutup()
    } catch (e) {
      toastGagal(e)
      setSibuk(false)
    }
  }
  const daftar = (
    <div role="group" aria-label="Bahan" className={tablet ? 'grid grid-cols-5 gap-2' : 'grid grid-cols-2 content-start gap-1.5'}>
      {BAHAN.map((b) => {
        const on = draf.includes(b)
        return (
          <button
            key={b}
            type="button"
            aria-pressed={on}
            onClick={() => setDraf((x) => (on ? x.filter((y) => y !== b) : [...x, b]))}
            className={cx(
              'flex min-w-0 items-center rounded-tombol border-[1.5px] font-semibold',
              tablet ? 'h-13 gap-1.5 text-base' : 'h-[50px] gap-2 text-[17px]',
              on ? 'border-tinta bg-tinta px-3 text-white' : 'border-tepi bg-white px-2',
            )}
          >
            {!on &&
              (fotoBahan(b) ? (
                <Image src={fotoBahan(b)} alt="" width={tablet ? 38 : 40} height={tablet ? 38 : 40} unoptimized className="block shrink-0" />
              ) : (
                <span aria-hidden="true" className="size-[18px] rounded-full" style={{ background: warnaBahan[b] }} />
              ))}
            <span className="flex-1 truncate text-left">{namaBahan[b]}</span>
            {on && <span className={tablet ? 'text-sm' : 'text-[15px]'}>habis</span>}
          </button>
        )
      })}
    </div>
  )
  const ringkas = (
    <div aria-live="polite">
      <div className={tablet ? 'text-lg leading-6 font-bold' : 'text-[17px] leading-[22px] font-bold'}>{d.judul}</div>
      <div className={tablet ? 'text-base leading-[22px]' : 'max-h-15 overflow-y-auto text-[15px] leading-5'}>{d.nama.join(', ')}</div>
    </div>
  )

  if (tablet)
    return (
      <Dialog judul="Bahan apa yang habis?" keterangan={teks.bahanManual} onTutup={onTutup} className="w-[860px]">
        {daftar}
        <div className="min-h-23 rounded-tombol bg-permukaan px-4 py-3.5">{ringkas}</div>
        <div className="flex justify-end gap-2.5">
          <Tombol className="h-15 text-lg" onClick={onTutup}>
            Tidak jadi
          </Tombol>
          <Tombol varian="utama" disabled={sibuk} className="h-15 min-w-50 text-xl" onClick={simpan}>
            Simpan
          </Tombol>
        </div>
      </Dialog>
    )
  return (
    <Lapisan posisi="penuh" label="Bahan habis" onTutup={onTutup} panelClassName="flex flex-col">
      <header className="flex shrink-0 items-center gap-2 pt-2.5 pr-3 pb-2 pl-4">
        <div className="flex-1">
          <h1 className="text-2xl leading-[29px] font-extrabold">Bahan apa yang habis?</h1>
          <p className="text-[15px] leading-[19px] text-teks-kedua">{teks.bahanManual}</p>
        </div>
        <button type="button" aria-label="Tutup" onClick={onTutup} className="flex size-12 items-center justify-center bg-transparent p-0">
          <Ikon nama="tutup" ukuran={22} />
        </button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pt-1 pb-2">{daftar}</div>
      <div className="shrink-0 border-t border-garis px-4 pt-2.5 pb-[calc(16px+env(safe-area-inset-bottom))]">
        {ringkas}
        <Tombol varian="utama" disabled={sibuk} className="mt-2.5 h-15 w-full text-xl font-extrabold" onClick={simpan}>
          Simpan
        </Tombol>
      </div>
    </Lapisan>
  )
}

export function DialogBahanHabis() {
  const dialog = useUi((s) => s.dialog)
  const buka = useUi((s) => s.bukaDialog)
  const habis = useBahanHabis()
  const tablet = useTablet()
  if (dialog !== 'bahanHabis' || tablet === null) return null
  return <IsiBahanHabis awal={habis} tablet={tablet} onTutup={() => buka(null)} />
}
