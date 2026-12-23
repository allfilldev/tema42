'use client'
import { useEffect } from 'react'
import { BATAS_PUTUS, dengar, INTERVAL_HIDUP, kirim, useSaluran } from '@/lib/saluran'

/**
 * Sinyal hidup dari jendela kasir dan deteksi layar pembeli terputus (PRD 5.12).
 * Selama jendela kasir tersembunyi, penghitungan dijeda karena browser memperlambat timer.
 */
export function useSaluranKasir(shiftId: string | undefined) {
  useEffect(() => {
    if (!shiftId) return
    const s = useSaluran.getState
    const terlihat = () => document.visibilityState === 'visible'
    const lepas = dengar((p) => {
      if (p.jenis === 'hidup' && p.dari === 'layar') s().setHidup(shiftId)
      else if (p.jenis === 'tutup' && s().status === 'tersambung') s().setStatus('terputus')
    })
    const hidup = () => terlihat() && kirim({ jenis: 'hidup', dari: 'kasir', shiftId })
    hidup()
    const iHidup = setInterval(hidup, INTERVAL_HIDUP)
    const iCek = setInterval(() => {
      if (!terlihat()) return
      const st = s()
      if (st.status === 'tersambung' && Date.now() - st.terakhir > BATAS_PUTUS) st.setStatus('terputus')
    }, 1_000)
    const onVis = () => {
      if (terlihat()) {
        s().geserBatas(Date.now())
        hidup()
      }
    }
    document.addEventListener('visibilitychange', onVis)
    return () => {
      lepas()
      clearInterval(iHidup)
      clearInterval(iCek)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [shiftId])
}

/** Pita "tidak tersambung" hanya bila pernah tersambung di shift ini. */
export function useLayarTerputus(shiftId: string | undefined): boolean {
  return useSaluran((s) => s.status === 'terputus' && !!shiftId && s.shiftTersambung === shiftId)
}

/** Buka atau fokuskan jendela layar pembeli tanpa membuka dua jendela. */
export function bukaLayarPembeli() {
  window.open('/antrian', 'braga-antrian')
}
