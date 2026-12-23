'use client'
import { useLiveQuery } from 'dexie-react-hooks'
import { usePathname } from 'next/navigation'
import { Fragment, useMemo, type ReactNode } from 'react'
import { bacaMeta } from '@/lib/aksi'
import { bacaKatalog, pasangKatalog } from '@/lib/katalog'
import { sha256 } from '@/lib/pin'

const BELUM = Symbol('belum')

/**
 * Muat katalog dari meta 'katalog' (Milestone 2). Isi aplikasi baru dirender setelah katalog siap.
 * Saat katalog berubah (owner menyimpan, di tab mana pun), isi dimuat ulang lewat `key` supaya tidak ada
 * layar yang memakai katalog lama. Layar pembeli /antrian tidak dimuat ulang (tombol Mulai tidak hilang).
 */
export function KatalogProvider({ children }: { children: ReactNode }) {
  const path = usePathname()
  const nilai = useLiveQuery(() => bacaMeta<unknown>('katalog'), [], BELUM as never) as unknown
  const versi = useMemo(() => {
    if (nilai === BELUM) return null
    pasangKatalog(bacaKatalog(nilai))
    return nilai === undefined ? 'bawaan' : sha256(JSON.stringify(nilai)).slice(0, 12)
  }, [nilai])
  if (versi === null) return null
  return <Fragment key={path.startsWith('/antrian') ? 'antrian' : versi}>{children}</Fragment>
}
