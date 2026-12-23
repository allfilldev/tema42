'use client'
import { useEffect, useState, type ReactNode } from 'react'
import { cekPenyimpanan, cobaLagi, pakaiTanpaSimpan } from '@/lib/penyimpanan'
import { teks } from '@/content/teks'
import { useUi } from '@/store/ui'
import { Ikon } from './Ikon'
import { Tombol } from './ui/Tombol'
import { Pita } from './ui/Pita'
import { AreaCetak } from './cetak/AreaCetak'
import { LayarPenuh } from './LayarPenuh'
import { KatalogProvider } from './KatalogProvider'

/**
 * Cek penyimpanan saat aplikasi dibuka (PRD 5.16). Bila diblokir: layar diblokir dengan
 * "Coba lagi" dan "Pakai tanpa simpan". Mode tanpa simpan memasang pita merah tetap.
 */
export function Gerbang({ children }: { children: ReactNode }) {
  const status = useUi((s) => s.statusSimpan)
  const setStatus = useUi((s) => s.setStatusSimpan)
  const [sibuk, setSibuk] = useState(false)

  useEffect(() => {
    if (useUi.getState().statusSimpan !== 'memeriksa') return
    cekPenyimpanan().then((ok) => setStatus(ok ? 'ok' : 'diblokir'))
  }, [setStatus])

  if (status === 'memeriksa') return null
  if (status === 'diblokir')
    return (
      <main className="flex min-h-dvh items-center justify-center px-5 py-6 lg:px-0">
        <div className="flex w-full max-w-[760px] flex-col gap-4 lg:gap-5">
          <div className="text-batal">
            <Ikon nama="peringatan" ukuran={64} className="size-14 lg:size-16" />
          </div>
          <h1 className="text-[34px] leading-[39px] font-black text-balance lg:text-[44px] lg:leading-[50px]">Browser ini tidak mengizinkan penyimpanan.</h1>
          <p className="text-lg leading-[26px] lg:text-[21px] lg:leading-[30px]">
            Tanpa penyimpanan, transaksi tidak bisa dicatat. Buka di tab biasa, bukan mode penyamaran, lalu izinkan data situs untuk alamat ini.
          </p>
          <div className="mt-2 flex flex-col gap-2.5 lg:flex-row lg:gap-3">
            <Tombol
              varian="utama"
              disabled={sibuk}
              className="h-16 px-9 text-xl font-extrabold lg:h-18"
              onClick={async () => {
                setSibuk(true)
                setStatus((await cobaLagi()) ? 'ok' : 'diblokir')
                setSibuk(false)
              }}
            >
              Coba lagi
            </Tombol>
            <Tombol
              disabled={sibuk}
              className="h-15 text-[17px] lg:h-18 lg:text-lg"
              onClick={async () => {
                setSibuk(true)
                try {
                  await pakaiTanpaSimpan()
                  setStatus('tanpaSimpan')
                } finally {
                  setSibuk(false)
                }
              }}
            >
              Pakai tanpa simpan
            </Tombol>
          </div>
          <p className="text-base leading-[22px] text-teks-kedua lg:text-[17px] lg:leading-6">Tanpa simpan, semua data hilang saat tab ditutup.</p>
        </div>
      </main>
    )
  // Kolom setinggi layar: pita tanpa simpan tetap di atas, isi mengisi sisanya.
  return (
    <div className="flex h-dvh flex-col">
      {status === 'tanpaSimpan' && <Pita jenis="batal" className="shrink-0">{teks.tanpaSimpan}</Pita>}
      <div id="isi" className="min-h-0 flex-1 overflow-y-auto">
        <KatalogProvider>{children}</KatalogProvider>
      </div>
      <AreaCetak />
      <LayarPenuh />
    </div>
  )
}
