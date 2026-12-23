'use client'
import { usaha } from '@/lib/katalog'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cx } from '@/lib/cx'
import { TautanTombol } from '@/components/ui/Tombol'
import type { Akun } from '@/lib/tipe'

/** Menu panel owner. */
export const MENU_OWNER = [
  { href: '/owner', nama: 'Ringkasan' },
  { href: '/owner/menu', nama: 'Menu' },
  { href: '/owner/pilihan', nama: 'Pilihan' },
  { href: '/owner/bahan', nama: 'Bahan' },
  { href: '/owner/usaha', nama: 'Usaha' },
  { href: '/owner/akun', nama: 'Akun' },
  { href: '/owner/data', nama: 'Data' },
] as const

export const aktifOwner = (path: string, href: string) => (href === '/owner' ? path === '/owner' : path.startsWith(href))

/** Nav atas panel owner, gaya sama dengan NavAtas kasir. */
export function NavOwner({ akun }: { akun: Akun }) {
  const path = usePathname()
  return (
    <header className="flex h-16 shrink-0 items-center border-b border-garis bg-white px-5">
      <div className="w-[190px] shrink-0">
        <div className="text-lg leading-[22px] font-extrabold">{usaha().nama}</div>
        <div className="truncate text-sm leading-[18px] text-teks-kedua">Panel owner, {akun.nama}</div>
      </div>
      <nav aria-label="Menu owner" className="flex min-w-0 flex-1 items-center">
        {MENU_OWNER.map((m) => {
          const aktif = aktifOwner(path, m.href)
          return (
            <Link
              key={m.href}
              href={m.href}
              aria-current={aktif ? 'page' : undefined}
              className={cx(
                'flex h-16 items-center border-y-[3px] border-transparent px-4 text-[17px]',
                aktif ? 'border-b-tinta font-bold text-tinta' : 'font-medium text-teks-kedua',
              )}
            >
              {m.nama}
            </Link>
          )
        })}
      </nav>
      <TautanTombol href="/kasir">Ke kasir</TautanTombol>
    </header>
  )
}
