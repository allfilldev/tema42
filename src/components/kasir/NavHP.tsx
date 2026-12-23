'use client'
import type { ReactNode } from 'react'
import { useUi } from '@/store/ui'
import { Ikon } from '@/components/Ikon'
import { Sheet } from '@/components/ui/Sheet'
import { tutupUntukPindah } from '@/components/ui/Lapisan'
import { kelasTombol, TautanTombol } from '@/components/ui/Tombol'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useAkunMasuk, useShiftTerbuka } from '@/lib/hooks'
import { bolehBuka } from '@/content/akses'
import { aktifOwner, MENU_OWNER } from '@/components/owner/NavOwner'

/** Tombol garis 48 × 48 pembuka sheet menu HP. */
export function TombolMenuHP() {
  const buka = useUi((s) => s.bukaDialog)
  return (
    <button type="button" aria-label="Menu lain" onClick={() => buka('menuHP')} className={kelasTombol('garis', 'md', 'w-12 px-0')}>
      <Ikon nama="menu" ukuran={22} />
    </button>
  )
}

/** Kepala halaman HP: judul dan tombol menu (canvas Tuang-HP-Riwayat dan lainnya). */
export function KepalaHP({ judul, kiri, kanan }: { judul: ReactNode; kiri?: ReactNode; kanan?: ReactNode }) {
  const shift = useShiftTerbuka()
  const adaShift = shift !== undefined && shift !== 'memuat'
  const path = usePathname()
  return (
    <header className="flex shrink-0 items-center gap-2 py-2.5 pr-3 pl-4">
      {kiri}
      <h1 className="min-w-0 flex-1 truncate text-2xl leading-[30px] font-extrabold">{judul}</h1>
      {kanan ??
        (path.startsWith('/owner') ? (
          <TautanTombol href="/kasir" className="px-3.5">
            Ke kasir
          </TautanTombol>
        ) : (
          adaShift && (
            <TautanTombol href="/kasir" className="px-3.5">
              Pesanan
            </TautanTombol>
          )
        ))}
      <TombolMenuHP />
    </header>
  )
}

const MENU_HP = [
  { href: '/kasir', nama: 'Pesanan', shift: true },
  { href: '/kasir/antrian', nama: 'Antrian', shift: true },
  { href: 'bahanHabis', nama: 'Bahan habis', shift: true },
  { href: '/kasir/riwayat', nama: 'Riwayat', shift: true },
  { href: '/kasir/kas', nama: 'Kas', shift: true },
  { href: '/kasir/laporan', nama: 'Laporan', shift: false },
  { href: '/kasir/info', nama: 'Info', shift: false },
] as const

/** Sheet menu HP (canvas Tuang-HP-Menu). */
export function SheetMenuHP() {
  const dialog = useUi((s) => s.dialog)
  const buka = useUi((s) => s.bukaDialog)
  const path = usePathname()
  const router = useRouter()
  const shift = useShiftTerbuka()
  const akun = useAkunMasuk()
  if (dialog !== 'menuHP' || !akun || akun === 'memuat') return null
  const adaShift = shift !== undefined && shift !== 'memuat'
  const diOwner = path.startsWith('/owner')
  // Panel owner: menu owner dan jalan kembali ke kasir. Kasir: menu sesuai role, owner mendapat tambahan "Owner".
  const isi: { href: string; nama: string }[] = diOwner
    ? [...MENU_OWNER.filter((m) => !aktifOwner(path, m.href)), { href: '/kasir', nama: 'Ke kasir' }]
    : [
        ...MENU_HP.filter((m) => m.href !== path && (adaShift || !m.shift) && (m.href === 'bahanHabis' || bolehBuka(m.href, akun.role))),
        ...(akun.role === 'owner' ? [{ href: '/owner', nama: 'Owner' }] : []),
      ]
  return (
    <Sheet label="Menu lain" onTutup={() => buka(null)}>
      <nav aria-label="Menu utama" className="grid grid-cols-2 gap-2">
        {isi.map((m) =>
          m.href === 'bahanHabis' ? (
            <button key={m.href} type="button" className={kelasTombol('garis', 'md', 'h-15 text-lg')} onClick={() => buka('bahanHabis')}>
              {m.nama}
            </button>
          ) : (
            <Link
              key={m.href}
              href={m.href}
              className={kelasTombol('garis', 'md', 'h-15 text-lg text-tinta')}
              onClick={(e) => {
                // Halaman baru menggantikan entri riwayat sheet.
                e.preventDefault()
                tutupUntukPindah()
                buka(null)
                router.replace(m.href)
              }}
            >
              {m.nama}
            </Link>
          ),
        )}
        {!adaShift && !diOwner && (
          <Link
            href="/kasir/buka-shift"
            className={kelasTombol('utama', 'md', 'col-span-2 h-15 text-lg text-tinta')}
            onClick={(e) => {
              e.preventDefault()
              tutupUntukPindah()
              buka(null)
              router.replace('/kasir/buka-shift')
            }}
          >
            Buka shift
          </Link>
        )}
      </nav>
    </Sheet>
  )
}
