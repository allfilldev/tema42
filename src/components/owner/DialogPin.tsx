'use client'
import { useState } from 'react'
import { cx } from '@/lib/cx'
import { Dialog } from '@/components/ui/Dialog'
import { Sheet } from '@/components/ui/Sheet'
import { Keypad, type TombolKeypad } from '@/components/ui/Keypad'
import { Tombol } from '@/components/ui/Tombol'

/** Atur PIN 4 angka: ketik, lalu ketik lagi. Keypad dan titik sama dengan Login. */
export function DialogPin({ judul, tablet, onSimpan, onTutup }: { judul: string; tablet: boolean; onSimpan: (pin: string) => void; onTutup: () => void }) {
  const [pertama, setPertama] = useState<string | null>(null)
  const [pin, setPin] = useState('')
  const [beda, setBeda] = useState(false)

  const tekan = (k: TombolKeypad) => {
    setBeda(false)
    if (k === 'Hapus') return setPin((v) => v.slice(0, -1))
    const baru = (pin + k).slice(0, 4)
    setPin(baru)
    if (baru.length < 4) return
    if (pertama === null) {
      setPertama(baru)
      setPin('')
    } else if (baru === pertama) onSimpan(baru)
    else {
      setBeda(true)
      setPertama(null)
      setPin('')
    }
  }

  const isi = (
    <>
      <p aria-live="polite" className={cx('text-center text-[17px] leading-6', beda ? 'font-bold text-batal' : 'text-teks-kedua')}>
        {beda ? 'PIN tidak sama. Ulangi dari awal.' : pertama === null ? 'Ketik 4 angka PIN baru.' : 'Ketik lagi PIN yang sama.'}
      </p>
      <div role="img" aria-label={`${pin.length} dari 4 digit PIN`} className="flex justify-center gap-4">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={cx('size-5 rounded-full border-2 border-tinta', i < pin.length && 'bg-tinta')} />
        ))}
      </div>
      <Keypad tinggi={tablet ? 'h-17' : 'h-15'} onTekan={tekan} className="gap-2 [&>button]:text-2xl" />
      <Tombol className="h-14" onClick={onTutup}>
        Tidak jadi
      </Tombol>
    </>
  )
  return tablet ? (
    <Dialog judul={judul} onTutup={onTutup} className="w-[440px]">
      {isi}
    </Dialog>
  ) : (
    <Sheet label={judul} onTutup={onTutup} className="gap-4 pt-5">
      <h2 className="text-2xl font-extrabold">{judul}</h2>
      {isi}
    </Sheet>
  )
}
