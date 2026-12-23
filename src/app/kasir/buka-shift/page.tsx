'use client'
import { useRouter } from 'next/navigation'
import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { usaha } from '@/content/usaha'
import { namaBahan, type BahanId } from '@/content/menu'
import { bahanAdaLagi, bukaShift } from '@/lib/aksi'
import { db } from '@/lib/db'
import { useBahanHabis, useSekarang, useTablet } from '@/lib/hooks'
import { angka, rp } from '@/lib/format'
import { formatTanggalTanpaTahun, tanggalJakarta } from '@/lib/waktu'
import { urutanShift } from '@/lib/shift'
import { toastGagal } from '@/store/ui'
import { cx } from '@/lib/cx'
import { Tombol } from '@/components/ui/Tombol'
import { DialogNominal } from '@/components/kasir/DialogNominal'

const ON = 'border-tinta bg-tinta text-white'
const OFF = 'border-tepi bg-white text-tinta'

/** Buka shift (PRD 5.2, canvas Tuang-Buka-Shift dan Tuang-HP-Buka-Shift). */
export default function BukaShift() {
  const router = useRouter()
  const tablet = useTablet()
  const kini = useSekarang(30_000)
  const tanggal = tanggalJakarta(kini)
  const urutan = useLiveQuery(async () => urutanShift(await db().shift.toArray(), tanggal), [tanggal], 1)
  const habis = useBahanHabis()
  const [kasir, setKasir] = useState<string>(usaha.kasir[0])
  const [modal, setModal] = useState<number>(usaha.modal.bawaan)
  const [nominal, setNominal] = useState(false)
  const [sibuk, setSibuk] = useState(false)
  const lain = !(usaha.modal.pilihan as readonly number[]).includes(modal)

  const buka = async () => {
    setSibuk(true)
    try {
      await bukaShift({ kasir, modalAwal: modal })
      router.replace('/kasir')
    } catch (e) {
      toastGagal(e)
      setSibuk(false)
    }
  }

  const pilih = 'h-14 min-w-0 flex-1 rounded-tombol border-[1.5px] p-0 text-lg font-bold lg:h-15'

  return (
    <div className="flex flex-1 items-start justify-center overflow-y-auto lg:items-center">
      <main className="flex min-h-full w-full flex-col gap-[22px] px-4 pt-7 pb-4 lg:min-h-0 lg:w-[640px] lg:gap-[26px] lg:p-0">
        <div>
          <div className="text-base text-teks-kedua lg:text-lg">
            {formatTanggalTanpaTahun(tanggal)}, shift {urutan}
          </div>
          <h1 className="mt-1.5 text-[32px] leading-[38px] font-extrabold text-balance lg:text-[44px] lg:leading-[52px]">Es penuh, gelas rapi, ayo buka.</h1>
        </div>
        <div role="group" aria-label="Kasir" className="flex shrink-0 gap-1.5 lg:gap-2">
          {usaha.kasir.map((k) => (
            <button key={k} type="button" aria-pressed={kasir === k} onClick={() => setKasir(k)} className={cx(pilih, kasir === k ? ON : OFF)}>
              {k}
            </button>
          ))}
        </div>
        <div>
          <div className="text-[17px] text-teks-kedua lg:text-lg">Modal kas di laci</div>
          <div aria-live="polite" className="mb-2.5 text-[54px] leading-[62px] font-extrabold lg:mb-3 lg:text-[72px] lg:leading-20">
            {rp(modal)}
          </div>
          <div role="group" aria-label="Modal" className="flex shrink-0 gap-1.5 lg:gap-2">
            {usaha.modal.pilihan.map((m) => (
              <button key={m} type="button" aria-pressed={modal === m} onClick={() => setModal(m)} className={cx(pilih, modal === m ? ON : OFF)}>
                {angka(m)}
              </button>
            ))}
            <button type="button" aria-pressed={lain} onClick={() => setNominal(true)} className={cx(pilih, 'text-base lg:text-lg', lain ? ON : OFF)}>
              {tablet ? 'Nominal lain' : 'Lain'}
            </button>
          </div>
        </div>
        {habis.map((b: BahanId) => (
          <div key={b} className="flex items-center gap-3 rounded-tombol bg-ingat-latar py-3 pr-3 pl-3 text-base leading-[21px] font-semibold text-ingat lg:py-2.5 lg:pr-2.5 lg:pl-[18px] lg:text-[17px] lg:leading-[22px]">
            <span className="flex-1">{namaBahan[b]} masih ditandai habis.</span>
            <Tombol onClick={() => bahanAdaLagi(b).catch(toastGagal)} className="px-3.5 lg:px-[18px]">
              Sudah ada lagi
            </Tombol>
          </div>
        ))}
        <div className="flex-1 lg:hidden" />
        <Tombol varian="utama" disabled={sibuk} onClick={buka} className="h-16 text-[22px] font-extrabold lg:h-19 lg:text-[26px]">
          Buka shift
        </Tombol>
      </main>
      {nominal && (
        <DialogNominal
          judul="Modal kas di laci"
          awal={lain ? modal : 0}
          onTutup={() => setNominal(false)}
          onSimpan={(n) => {
            setModal(n)
            setNominal(false)
          }}
        />
      )}
    </div>
  )
}
