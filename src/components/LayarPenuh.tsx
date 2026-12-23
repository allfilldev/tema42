'use client'
import { useEffect, useState } from 'react'
import { hapusDataLama, simpanUlangSekarang } from '@/lib/penyimpanan'
import { unduhCadangan } from '@/lib/aksiData'
import { useUi } from '@/store/ui'
import { Ikon } from './Ikon'
import { Tombol } from './ui/Tombol'

/**
 * Penyimpanan penuh (PRD 5.16, canvas Tuang-Error-Penuh dan Tuang-HP-Error-Penuh).
 * Data ditahan di memori; selama itu `beforeunload` dipasang.
 */
export function LayarPenuh() {
  const tertahan = useUi((s) => s.tertahan)
  const diunduh = useUi((s) => s.cadanganDiunduh)
  const [pesan, setPesan] = useState('')
  const [sibuk, setSibuk] = useState(false)

  useEffect(() => {
    if (!tertahan) return
    const tahan = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', tahan)
    return () => window.removeEventListener('beforeunload', tahan)
  }, [tertahan])

  if (!tertahan) return null

  const unduh = async () => {
    setSibuk(true)
    try {
      await unduhCadangan()
      setPesan('Cadangan terunduh. Sekarang data lama boleh dihapus.')
    } catch {
      setPesan('Cadangan gagal dibuat. Coba lagi.')
    } finally {
      setSibuk(false)
    }
  }
  const hapus = async () => {
    setSibuk(true)
    try {
      const h = await hapusDataLama()
      setPesan(h.shift ? `${h.shift} shift lama dan ${h.transaksi} transaksinya dihapus. Menyimpan ulang…` : 'Tidak ada data lebih dari 90 hari. Menyimpan ulang…')
      await simpanUlangSekarang()
    } catch {
      setPesan('Data lama gagal dihapus. Coba lagi.')
    } finally {
      setSibuk(false)
    }
  }

  return (
    <div role="alertdialog" aria-modal="true" aria-labelledby="judul-penuh" className="fixed inset-0 z-50 flex bg-white px-5 pt-6 pb-5 lg:items-center lg:justify-center lg:p-0">
      <div className="flex w-full flex-col lg:w-[760px] lg:gap-5">
        <div className="flex flex-1 flex-col justify-center gap-4 lg:flex-none lg:gap-5">
          <div className="text-batal">
            <Ikon nama="peringatan" ukuran={64} className="size-14 lg:size-16" />
          </div>
          <h1 id="judul-penuh" className="text-[34px] leading-[39px] font-black text-balance lg:text-[44px] lg:leading-[50px]">
            Penyimpanan browser penuh.
          </h1>
          <p className="text-lg leading-[26px] lg:text-[21px] lg:leading-[30px]">{tertahan.label} belum tersimpan. Datanya masih ditahan di layar ini, jangan tutup tab.</p>
        </div>
        <div className="flex flex-col gap-2.5 lg:mt-2 lg:flex-row lg:gap-3">
          <Tombol varian="utama" disabled={sibuk} className="h-16 text-xl font-extrabold lg:h-18 lg:px-9" onClick={unduh}>
            Unduh cadangan dulu
          </Tombol>
          <Tombol varian="batal" disabled={sibuk || !diunduh} className="h-15 text-[17px] lg:h-18 lg:text-lg" onClick={hapus}>
            Hapus data lebih dari 90 hari
          </Tombol>
        </div>
        <p aria-live="polite" className="mt-1 text-base leading-[22px] text-teks-kedua lg:text-[17px] lg:leading-6">
          {pesan || (diunduh ? 'Setelah ada ruang, transaksi disimpan ulang otomatis.' : 'Hapus data lama aktif setelah cadangan diunduh. Setelah ada ruang, transaksi disimpan ulang otomatis.')}
        </p>
      </div>
    </div>
  )
}
