'use client'
import { useEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { cx } from '@/lib/cx'

/** popstate yang dipicu sendiri oleh history.back() saat lapisan ditutup lewat tombol. */
let abaikanPop = 0
let popIniDiabaikan = false
let globalDipasang = false
/** pushState yang menunggu history.back() milik lapisan sebelumnya selesai. */
let tertunda: (() => void)[] = []
/** Tumpukan lapisan terbuka; hanya yang paling atas menanggapi Esc dan tombol kembali. */
const tumpukan: object[] = []
const diAtas = (x: object) => tumpukan[tumpukan.length - 1] === x
function pasangGlobal() {
  if (globalDipasang) return
  globalDipasang = true
  // Didaftarkan sebelum listener lapisan mana pun, jadi selalu jalan lebih dulu.
  window.addEventListener('popstate', () => {
    popIniDiabaikan = abaikanPop > 0
    if (popIniDiabaikan) abaikanPop--
    if (abaikanPop === 0 && tertunda.length) {
      const fs = tertunda
      tertunda = []
      fs.forEach((f) => f())
    }
  })
}

/**
 * Panggil sebelum menutup lapisan karena pindah halaman dengan router.replace:
 * entri riwayat lapisan diganti halaman baru, jadi tidak perlu history.back().
 */
let lewatiKembali = false
export function tutupUntukPindah() {
  lewatiKembali = true
}

const FOKUSABLE = 'button:not([disabled]),a[href],input:not([disabled]),textarea,select,[tabindex]:not([tabindex="-1"])'

/**
 * Dasar Dialog dan Sheet (PRD 8.3, 10): tutup lewat latar, Esc, atau tombol kembali HP;
 * fokus masuk ke dalam lalu kembali ke pemicunya; Tab berputar di dalam.
 */
export function Lapisan({
  label,
  onTutup,
  children,
  posisi,
  panelClassName,
}: {
  label: string
  onTutup: () => void
  children: ReactNode
  posisi: 'tengah' | 'bawah' | 'penuh'
  panelClassName?: string
}) {
  const panel = useRef<HTMLDivElement>(null)
  const tutupRef = useRef(onTutup)
  useEffect(() => {
    tutupRef.current = onTutup
  })

  useEffect(() => {
    const pemicu = document.activeElement as HTMLElement | null
    const el = panel.current
    ;(el?.querySelector<HTMLElement>('[data-autofocus]') ?? el?.querySelector<HTMLElement>(FOKUSABLE) ?? el)?.focus()

    pasangGlobal()
    // Tombol kembali HP menutup lapisan: dorong satu entri riwayat.
    // Ditunda supaya mount ganda StrictMode tidak menyentuh riwayat.
    const tanda = { bragaLapisan: Math.random() }
    let didorong = false
    const dorong = () => {
      history.pushState(tanda, '')
      didorong = true
    }
    const tunda = setTimeout(() => {
      if (abaikanPop > 0) tertunda.push(dorong)
      else dorong()
    }, 0)
    let lewatKembali = false
    tumpukan.push(tanda)
    const onPop = () => {
      if (popIniDiabaikan || !diAtas(tanda)) return
      lewatKembali = true
      tutupRef.current()
    }
    const onKey = (e: KeyboardEvent) => {
      if (!diAtas(tanda)) return
      if (e.key === 'Escape') {
        e.stopPropagation()
        tutupRef.current()
      } else if (e.key === 'Tab' && el) {
        const f = [...el.querySelectorAll<HTMLElement>(FOKUSABLE)]
        if (!f.length) return
        const [awal, akhir] = [f[0], f[f.length - 1]]
        if (e.shiftKey && document.activeElement === awal) {
          e.preventDefault()
          akhir.focus()
        } else if (!e.shiftKey && document.activeElement === akhir) {
          e.preventDefault()
          awal.focus()
        }
      }
    }
    window.addEventListener('popstate', onPop)
    document.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('popstate', onPop)
      document.removeEventListener('keydown', onKey)
      clearTimeout(tunda)
      tumpukan.splice(tumpukan.indexOf(tanda), 1)
      tertunda = tertunda.filter((f) => f !== dorong)
      const lewati = lewatiKembali
      lewatiKembali = false
      if (!lewati && didorong && !lewatKembali && history.state?.bragaLapisan === tanda.bragaLapisan) {
        abaikanPop++
        history.back()
      }
      if (!lewati) pemicu?.focus?.()
    }
  }, [])

  return createPortal(
    <div
      className={cx(
        'fixed inset-0 z-40 flex animate-pudar bg-tinta/55',
        posisi === 'tengah' ? 'items-center justify-center p-4' : posisi === 'penuh' ? 'flex-col bg-white' : 'flex-col justify-end',
      )}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onTutup()
      }}
    >
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        className={cx(
          'flex flex-col bg-white outline-none',
          posisi === 'tengah'
            ? 'max-h-full max-w-full animate-masuk rounded-dialog p-7'
            : posisi === 'penuh'
              ? 'h-full w-full animate-sheet'
              : 'max-h-[88%] animate-sheet overflow-y-auto overscroll-contain rounded-t-dialog p-4 pb-[calc(16px+env(safe-area-inset-bottom))]',
          panelClassName,
        )}
      >
        {children}
      </div>
    </div>,
    document.body,
  )
}
