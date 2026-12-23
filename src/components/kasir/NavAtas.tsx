'use client'
import { usaha } from '@/lib/katalog'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useJumlahMenunggu, type MEMUAT } from '@/lib/hooks'
import { useUi } from '@/store/ui'
import { cx } from '@/lib/cx'
import { TautanTombol, Tombol } from '@/components/ui/Tombol'
import { bolehBuka } from '@/content/akses'
import type { Akun, Shift } from '@/lib/tipe'

export const MENU_UTAMA = [
  { href: '/kasir', nama: 'Pesanan' },
  { href: '/kasir/antrian', nama: 'Antrian' },
  { href: '/kasir/riwayat', nama: 'Riwayat' },
  { href: '/kasir/laporan', nama: 'Laporan' },
  { href: '/kasir/info', nama: 'Info' },
] as const

/** Nav atas tablet (canvas Tuang-Pesanan, tinggi 64). */
export function NavAtas({ shift, akun }: { shift: Shift | undefined | typeof MEMUAT; akun: Akun }) {
  const path = usePathname()
  const menunggu = useJumlahMenunggu()
  const buka = useUi((s) => s.bukaDialog)
  const s = shift && shift !== 'memuat' ? shift : undefined
  return (
    <header className="flex h-16 shrink-0 items-center border-b border-garis bg-white px-5">
      <div className="w-[190px] shrink-0">
        <div className="text-lg leading-[22px] font-extrabold">{usaha().nama}</div>
        <div className="truncate text-sm leading-[18px] text-teks-kedua">{s ? `${akun.nama}, shift ${s.urutan}` : `${akun.nama}, belum ada shift`}</div>
      </div>
      <nav aria-label="Menu utama" className="flex min-w-0 flex-1 items-center">
        {MENU_UTAMA.filter((m) => bolehBuka(m.href, akun.role)).map((m) => {
          const aktif = m.href === '/kasir' ? path === '/kasir' : path.startsWith(m.href)
          return (
            <Link
              key={m.href}
              href={m.href}
              aria-current={aktif ? 'page' : undefined}
              className={cx(
                'flex h-16 items-center gap-2 border-y-[3px] border-transparent px-4 text-[17px]',
                aktif ? 'border-b-tinta font-bold text-tinta' : 'font-medium text-teks-kedua',
              )}
            >
              {m.nama}
              {m.href === '/kasir/antrian' && menunggu > 0 && (
                <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-ingat-latar px-1.5 text-sm font-bold text-ingat">
                  {menunggu}
                  <span className="sr-only"> menunggu</span>
                </span>
              )}
            </Link>
          )
        })}
      </nav>
      <div className="flex items-center gap-2">
        {s && (
          <>
            <TautanTombol href="/kasir/kas">Kas</TautanTombol>
            <Tombol onClick={() => buka('bahanHabis')}>Bahan habis</Tombol>
          </>
        )}
        {akun.role === 'owner' && (
          <TautanTombol href="/owner" varian="gelap" className="text-white!">
            Owner
          </TautanTombol>
        )}
      </div>
    </header>
  )
}
