'use client'
import { useEffect } from 'react'
import { nomor as fmtNomor } from '@/lib/format'
import { useUi } from '@/store/ui'

/** Nomor besar di layar kasir saat Panggil, 5 detik, tutup dengan ketukan (canvas Tuang-Panggil). */
export function PanggilBesar() {
  const p = useUi((s) => s.panggilan)
  const tutup = useUi((s) => s.tutupPanggilan)
  const jeda = useUi((s) => s.tambahJedaKunci)
  const ada = !!p
  useEffect(() => {
    if (!ada) return
    jeda(1)
    return () => jeda(-1)
  }, [ada, jeda])
  if (!p) return null
  return (
    <button
      type="button"
      onClick={tutup}
      aria-label="Tutup panggilan"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-tinta p-0 text-white"
    >
      <span className="text-[30px] font-semibold">Silakan ambil</span>
      <span key={p.id} aria-live="polite" className="animate-panggil text-[200px] leading-none font-black text-es lg:text-[420px]">
        {fmtNomor(p.nomor)}
      </span>
      <span className="max-w-full truncate px-6 text-[28px] leading-[1.2] font-extrabold lg:text-[60px]">{p.nama}</span>
    </button>
  )
}
