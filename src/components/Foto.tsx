'use client'
import Image from 'next/image'
import type { CSSProperties } from 'react'
import { cariBahan, warnaBahan, type Bahan, type Menu } from '@/lib/katalog'
import { useFotoUrl } from '@/lib/foto'
import { cx } from '@/lib/cx'
import { GelasIlustrasi, warnaGelas } from './GelasIlustrasi'

/** Gambar dari path bawaan (next/image) atau object URL foto unggahan (img biasa). */
function Gambar({ src, ukuran, className, style }: { src: string; ukuran: number; className?: string; style?: CSSProperties }) {
  if (src.startsWith('blob:'))
    // eslint-disable-next-line @next/next/no-img-element -- object URL dari IndexedDB, bukan aset statis
    return <img src={src} alt="" width={ukuran} height={ukuran} className={className} style={style} />
  return <Image src={src} alt="" width={ukuran} height={ukuran} unoptimized className={className} style={style} />
}

/** Foto bahan: unggahan owner, foto bawaan, atau lingkaran warna cairannya. */
export function FotoBahan({ id, bahan, ukuran, className, style }: { id: string; bahan?: Pick<Bahan, 'foto' | 'fotoId' | 'warna'>; ukuran: number; className?: string; style?: CSSProperties }) {
  // `bahan` untuk pratinjau draf yang belum tersimpan di katalog.
  const b = bahan ?? cariBahan(id)
  const unggahan = useFotoUrl(b?.fotoId)
  const src = unggahan ?? (b?.fotoId ? undefined : b?.foto)
  if (src) return <Gambar src={src} ukuran={ukuran} className={cx('block shrink-0 object-contain', b?.fotoId && 'rounded-full object-cover', className)} style={style} />
  return (
    <span aria-hidden="true" className={cx('block shrink-0 p-[12%]', className)} style={{ width: ukuran, height: ukuran, ...style }}>
      <span className="block size-full rounded-full" style={{ background: b?.warna ?? warnaBahan(id) }} />
    </span>
  )
}

/** Foto menu: unggahan owner, foto bawaan, atau gelas ilustrasi dari warna bahannya. */
export function FotoMenu({ menu, ukuran, className, style }: { menu: Pick<Menu, 'foto' | 'fotoId' | 'bahan'> | undefined; ukuran: number; className?: string; style?: CSSProperties }) {
  const unggahan = useFotoUrl(menu?.fotoId)
  const src = unggahan ?? (menu?.fotoId ? undefined : menu?.foto)
  if (src) return <Gambar src={src} ukuran={ukuran} className={cx('block shrink-0 rounded-tombol object-cover', className)} style={style} />
  return (
    <span aria-hidden="true" className={cx('flex shrink-0 items-end justify-center', className)} style={{ width: ukuran, height: ukuran, ...style }}>
      <GelasIlustrasi warna={warnaGelas(menu?.bahan ?? [])} lebar={Math.round(ukuran * 0.74)} className="h-full w-auto" />
    </span>
  )
}
