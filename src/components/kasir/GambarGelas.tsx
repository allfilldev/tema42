import { cariMenu } from '@/lib/katalog'
import { FotoMenu } from '@/components/Foto'
import { GelasIlustrasi, gelasTambahan, warnaGelas } from '@/components/GelasIlustrasi'
import { bahanGelas } from '@/lib/gelas'

import type { GelasDraf } from '@/lib/tipe'

/**
 * Gambar gelas di keranjang dan panel: foto untuk menu, ilustrasi untuk racik
 * (Keputusan Alan: foto untuk daftar pesanan, ilustrasi untuk gelas yang sedang dikustom).
 */
export function FotoGelas({ g, ukuran, className }: { g: Pick<GelasDraf, 'menu' | 'buah' | 'es' | 'topping'>; ukuran: number; className?: string }) {
  const m = g.menu !== 'racik' ? cariMenu(g.menu) : undefined
  if (m) return <FotoMenu menu={m} ukuran={ukuran} className={className} style={{ width: ukuran, height: ukuran }} />
  return <GelasIlustrasi warna={warnaGelas(bahanGelas(g), { es: g.es, topping: g.topping.length > 0 })} lebar={Math.round(ukuran * 0.74)} className={className} />
}

/** Ilustrasi gelas yang sedang dikustom: Tambahan memakai fotonya, gelas Reguler sedikit lebih kecil. */
export function IlustrasiAktif({ g, tambahan, lebar }: { g: GelasDraf; tambahan: boolean; lebar: number }) {
  if (tambahan)
    return cariMenu(g.menu) ? (
      <FotoMenu menu={cariMenu(g.menu)} ukuran={lebar + 4} />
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
