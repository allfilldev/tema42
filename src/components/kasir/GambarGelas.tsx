import Image from 'next/image'
import { fotoMenu, menuBySlug } from '@/content/menu'
import { GelasIlustrasi, gelasTambahan, warnaGelas } from '@/components/GelasIlustrasi'
import { bahanGelas } from '@/lib/gelas'
import { cx } from '@/lib/cx'
import type { GelasDraf } from '@/lib/tipe'

/**
 * Gambar gelas di keranjang dan panel: foto untuk menu, ilustrasi untuk racik
 * (Keputusan Alan: foto untuk daftar pesanan, ilustrasi untuk gelas yang sedang dikustom).
 */
export function FotoGelas({ g, ukuran, className }: { g: Pick<GelasDraf, 'menu' | 'buah' | 'es' | 'topping'>; ukuran: number; className?: string }) {
  if (g.menu !== 'racik' && menuBySlug.has(g.menu))
    return <Image src={fotoMenu(g.menu)} alt="" width={ukuran} height={ukuran} unoptimized className={cx('block shrink-0 rounded-tombol object-cover', className)} style={{ width: ukuran, height: ukuran }} />
  return <GelasIlustrasi warna={warnaGelas(bahanGelas(g), { es: g.es, topping: g.topping.length > 0 })} lebar={Math.round(ukuran * 0.74)} className={className} />
}

/** Ilustrasi gelas yang sedang dikustom: Tambahan memakai fotonya, gelas Reguler sedikit lebih kecil. */
export function IlustrasiAktif({ g, tambahan, lebar }: { g: GelasDraf; tambahan: boolean; lebar: number }) {
  if (tambahan)
    return menuBySlug.has(g.menu) ? (
      <Image src={fotoMenu(g.menu)} alt="" width={lebar + 4} height={lebar + 4} unoptimized className="block shrink-0 rounded-tombol object-cover" />
    ) : (
      <GelasIlustrasi warna={gelasTambahan} lebar={lebar} />
    )
  return (
    <GelasIlustrasi
      warna={warnaGelas(bahanGelas(g), { es: g.es, topping: g.topping.length > 0 })}
      lebar={lebar}
      style={g.besar ? undefined : { transform: 'scale(.86)', transformOrigin: '50% 100%' }}
    />
  )
}
