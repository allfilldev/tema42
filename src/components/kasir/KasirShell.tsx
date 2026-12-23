'use client'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, type ReactNode } from 'react'
import { bacaDraft, simpanDraft } from '@/lib/aksi'
import { kunciLayar, terkunci } from '@/lib/kunci'
import { usaha } from '@/content/usaha'
import { usePengaturan, useShiftTerbuka, useTablet } from '@/lib/hooks'
import { draftDari, useKeranjang } from '@/store/keranjang'
import { useUi } from '@/store/ui'
import { Toast } from '@/components/ui/Toast'
import { NavAtas } from './NavAtas'
import { SheetMenuHP } from './NavHP'
import { DialogBahanHabis } from './DialogBahanHabis'
import { PanggilBesar } from '@/components/antrian/PanggilBesar'
import { useSaluranKasir } from '@/components/antrian/useSaluranKasir'

/** Halaman yang bisa dibuka tanpa shift (PRD 4.4). */
const TANPA_SHIFT = ['/kasir/buka-shift', '/kasir/laporan', '/kasir/info']
/** Halaman tablet tanpa nav atas (canvas Buka shift, Bayar, Selesai). */
const TANPA_NAV = ['/kasir/buka-shift', '/kasir/bayar', '/kasir/selesai']

let draftDimuat = false

/** Muat draft sekali per tab, lalu salin keranjang ke meta.draft setiap berubah (PRD 5.3). */
function useSinkronDraft(aktif: boolean) {
  useEffect(() => {
    if (!aktif) return
    let batal = false
    let tunda: ReturnType<typeof setTimeout> | undefined
    const pasang = () =>
      useKeranjang.subscribe((s, lama) => {
        if (s.gelas === lama.gelas && s.aktif === lama.aktif && s.nama === lama.nama && s.kanal === lama.kanal && s.nomorAplikasi === lama.nomorAplikasi && s.stamp === lama.stamp) return
        clearTimeout(tunda)
        tunda = setTimeout(() => simpanDraft(draftDari(s)), 250)
      })
    let lepas: (() => void) | undefined
    if (draftDimuat) lepas = pasang()
    else
      bacaDraft()
        .catch(() => undefined)
        .then((d) => {
          if (batal) return
          draftDimuat = true
          if (d && !useKeranjang.getState().gelas.length) useKeranjang.getState().muat(d)
          useKeranjang.getState().tandaiSiap()
          lepas = pasang()
        })
    return () => {
      batal = true
      clearTimeout(tunda)
      lepas?.()
    }
  }, [aktif])
}

/** Kunci otomatis setelah 10 menit tanpa sentuhan, dijeda di Bayar dan saat nomor besar tampil. */
function useKunciOtomatis(nyala: boolean) {
  const router = useRouter()
  const jeda = useUi((s) => s.jedaKunci)
  useEffect(() => {
    if (!nyala || jeda > 0) return
    let t: ReturnType<typeof setTimeout>
    const ulang = () => {
      clearTimeout(t)
      t = setTimeout(() => {
        kunciLayar()
        router.replace('/')
      }, usaha.kunciOtomatisMenit * 60_000)
    }
    ulang()
    const ev = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const
    ev.forEach((e) => window.addEventListener(e, ulang, { passive: true }))
    return () => {
      clearTimeout(t)
      ev.forEach((e) => window.removeEventListener(e, ulang))
    }
  }, [nyala, jeda, router])
}

export function KasirShell({ children }: { children: ReactNode }) {
  const router = useRouter()
  const path = usePathname()
  const tablet = useTablet()
  const shift = useShiftTerbuka()
  const pengaturan = usePengaturan()
  const kunci = tablet !== null && terkunci()

  // Penjaga rute (PRD 4.4): tujuan dihitung saat render, effect hanya mengarahkan.
  let tujuan: string | null = null
  if (kunci) tujuan = '/'
  else if (shift !== 'memuat') {
    if (!shift && !TANPA_SHIFT.includes(path)) tujuan = '/kasir/buka-shift'
    else if (shift && path === '/kasir/buka-shift') tujuan = '/kasir'
  }
  const boleh = tablet !== null && shift !== 'memuat' && !tujuan

  useEffect(() => {
    if (tujuan) router.replace(tujuan)
  }, [tujuan, router])

  useSinkronDraft(boleh && !!shift)
  useSaluranKasir(boleh && shift ? shift.id : undefined)
  useKunciOtomatis(boleh && pengaturan.kunciOtomatis)

  if (!boleh) return null
  const nav = tablet && !TANPA_NAV.includes(path)

  return (
    <div className="flex h-full">
      {/* Mengisi seluruh layar: tablet 1280 × 800 sama dengan canvas, desktop ikut melebar. */}
      <div className="relative flex h-full w-full flex-col">
        {nav && <NavAtas shift={shift} />}
        <div className="flex min-h-0 flex-1 flex-col">{children}</div>
      </div>
      <SheetMenuHP />
      <DialogBahanHabis />
      <PanggilBesar />
      <Toast />
    </div>
  )
}
