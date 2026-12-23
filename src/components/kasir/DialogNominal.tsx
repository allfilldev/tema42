'use client'
import { useState } from 'react'
import { useTablet } from '@/lib/hooks'
import { ketikNominal } from '@/lib/keypad'
import { rp } from '@/lib/format'
import { Dialog } from '@/components/ui/Dialog'
import { Sheet } from '@/components/ui/Sheet'
import { Keypad } from '@/components/ui/Keypad'
import { Tombol } from '@/components/ui/Tombol'

/** Nominal lain lewat keypad, gaya sama dengan keypad Bayar (PRD 5.18). */
export function DialogNominal({ judul, awal = 0, onSimpan, onTutup }: { judul: string; awal?: number; onSimpan: (n: number) => void; onTutup: () => void }) {
  const tablet = useTablet()
  const [n, setN] = useState(awal)
  const isi = (
    <>
      <div aria-live="polite" className="flex h-20 items-center justify-end rounded-tombol border-[1.5px] border-tepi px-4 text-[40px] font-extrabold">
        {rp(n)}
      </div>
      <Keypad kiriBawah="000" tinggi={tablet ? 'h-19' : 'h-15'} onTekan={(k) => setN((v) => ketikNominal(v, k))} className="gap-2 [&>button]:text-2xl" />
      <div className="flex gap-2.5">
        <Tombol className="h-15 text-lg" onClick={onTutup}>
          Tidak jadi
        </Tombol>
        <Tombol varian="utama" className="h-15 flex-1 text-xl" disabled={n <= 0} onClick={() => onSimpan(n)}>
          Pakai {rp(n)}
        </Tombol>
      </div>
    </>
  )
  return tablet ? (
    <Dialog judul={judul} onTutup={onTutup} className="w-[480px]">
      {isi}
    </Dialog>
  ) : (
    <Sheet label={judul} onTutup={onTutup}>
      <h2 className="text-2xl font-extrabold">{judul}</h2>
      {isi}
    </Sheet>
  )
}
