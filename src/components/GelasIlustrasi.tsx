import { warnaBahan, type BahanId, type Tingkat } from '@/content/menu'
import { cx } from '@/lib/cx'

/** Warna tiga lapis cairan, es batu, dan titik topping. Logika `warna` dan `gl` di canvas. */
export interface WarnaGelas {
  c1: string
  c2: string
  c3: string
  /** es batu atas (es normal atau sedikit) */
  i1: boolean
  /** es batu bawah (es normal saja) */
  i2: boolean
  topping: boolean
}

const ABU_TAMBAHAN = 'var(--color-gelas-tambahan)'
const ABU_KOSONG = 'var(--color-gelas)'

export function warnaGelas(bahan: readonly BahanId[], opsi?: { es?: Tingkat; topping?: boolean }): WarnaGelas {
  // Yogurt hanya ikut mewarnai bila bahannya kurang dari 3.
  const b = bahan.filter((x) => x !== 'yogurt' || bahan.length < 3)
  const a: BahanId[] = b.length ? b : ['yogurt']
  const es = opsi?.es
  return {
    c1: warnaBahan[a[0]],
    c2: warnaBahan[a.length > 1 ? a[1] : a[0]],
    c3: warnaBahan[a[a.length - 1]],
    i1: es !== undefined && es !== 'tanpa',
    i2: es === 'normal',
    topping: !!opsi?.topping,
  }
}

export const gelasTambahan: WarnaGelas = { c1: ABU_TAMBAHAN, c2: ABU_TAMBAHAN, c3: ABU_TAMBAHAN, i1: false, i2: false, topping: false }
export const gelasKosong: WarnaGelas = { c1: ABU_KOSONG, c2: ABU_KOSONG, c3: ABU_KOSONG, i1: false, i2: false, topping: false }

/** Gelas ilustrasi berlapis, viewBox 40 × 50 (canvas Tuang-Pesanan). */
export function GelasIlustrasi({ warna, lebar = 40, className, style }: { warna: WarnaGelas; lebar?: number; className?: string; style?: React.CSSProperties }) {
  return (
    <svg aria-hidden="true" width={lebar} height={(lebar * 5) / 4} viewBox="0 0 40 50" className={cx('block shrink-0', className)} style={style}>
      <path d="M27 1L24.5 12" className="stroke-tinta" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M6 12H34L30.6 47Q30.4 49 28.4 49H11.6Q9.6 49 9.4 47Z" className="fill-gelas" />
      <path d="M7.3 18H32.7L31.8 28H8.2Z" style={{ fill: warna.c1 }} />
      <path d="M8.2 27.8H31.8L30.9 37.6H9.1Z" style={{ fill: warna.c2 }} />
      <path d="M9.1 37.4H30.9L30.1 46Q30 47.4 28.4 47.4H11.6Q10 47.4 9.9 46Z" style={{ fill: warna.c3 }} />
      <g className="fill-white" fillOpacity=".6">
        <rect x="10" y="19.5" width="7" height="7" rx="1.6" transform="rotate(-10 13 23)" opacity={warna.i1 ? 1 : 0} />
        <rect x="22" y="21" width="7" height="7" rx="1.6" transform="rotate(12 25 24)" opacity={warna.i1 ? 1 : 0} />
        <rect x="16" y="28" width="7" height="7" rx="1.6" transform="rotate(8 19 31)" opacity={warna.i2 ? 1 : 0} />
      </g>
      <g className="fill-tinta" opacity={warna.topping ? 1 : 0}>
        <circle cx="14" cy="41" r="1.1" />
        <circle cx="18" cy="44" r="1.1" />
        <circle cx="22" cy="40.5" r="1.1" />
        <circle cx="26" cy="43.5" r="1.1" />
      </g>
      <rect x="4" y="9.5" width="32" height="4.4" rx="2.2" className="fill-gelas-tutup" />
    </svg>
  )
}

function GelasPenuh({ transform, warna }: { transform: string; warna: string }) {
  return (
    <g transform={transform}>
      <path d="M27 1L24.5 12" className="stroke-tinta" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M6 12H34L30.6 47Q30.4 49 28.4 49H11.6Q9.6 49 9.4 47Z" className="fill-gelas" />
      <path d="M7.3 18H32.7L30.1 46Q30 47.4 28.4 47.4H11.6Q10 47.4 9.9 46Z" style={{ fill: warna }} />
      <g className="fill-white" fillOpacity=".6">
        <rect x="11" y="20" width="7" height="7" rx="1.6" transform="rotate(-10 14 23)" />
        <rect x="21" y="23" width="7" height="7" rx="1.6" transform="rotate(12 24 26)" />
      </g>
      <rect x="4" y="9.5" width="32" height="4.4" rx="2.2" className="fill-gelas-tutup" />
    </g>
  )
}

/** Tiga gelas untuk Login dan layar kosong (viewBox 132 × 76). */
export function TigaGelas({
  lebar = 440,
  className,
  warna = [warnaBahan.mangga, warnaBahan.semangka, warnaBahan.alpukat],
}: {
  lebar?: number
  className?: string
  /** warna kiri, tengah, kanan */
  warna?: [string, string, string]
}) {
  return (
    <svg aria-hidden="true" width={lebar} height={Math.round((lebar * 76) / 132)} viewBox="0 0 132 76" className={cx('block', className)}>
      <GelasPenuh transform="translate(0,14) scale(1.2)" warna={warna[0]} />
      <GelasPenuh transform="translate(40,0) scale(1.5)" warna={warna[1]} />
      <GelasPenuh transform="translate(92,20) scale(1.1)" warna={warna[2]} />
    </svg>
  )
}

/** Tiga gelas layar kosong Antrian dan Riwayat: alpukat, semangka, mangga. */
export const WARNA_KOSONG: [string, string, string] = [warnaBahan.alpukat, warnaBahan.semangka, warnaBahan.mangga]
