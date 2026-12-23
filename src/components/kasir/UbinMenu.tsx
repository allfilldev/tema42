import Image from 'next/image'
import { fotoMenu, namaBahan, type BahanId, type Menu } from '@/content/menu'
import { angka } from '@/lib/format'
import { cx } from '@/lib/cx'

/**
 * Ubin menu (PRD 5.3): nama, harga, foto kanan bawah, lencana jumlah gelas.
 * Menu yang bahannya habis: garis putus, tanpa foto, harga diganti "Mangga habis".
 */
export function UbinMenu({
  menu,
  harga,
  jumlah = 0,
  aktif = false,
  habis,
  hp = false,
  isi = false,
  onPilih,
}: {
  menu: Menu
  harga: number
  jumlah?: number
  aktif?: boolean
  habis?: BahanId
  hp?: boolean
  /** tinggi mengikuti baris grid (tablet dan desktop), minimal ukuran canvas */
  isi?: boolean
  onPilih: () => void
}) {
  const tambahan = menu.kategori === 'tambahan'
  const ukuranFoto = tambahan ? 44 : hp ? 64 : 52
  return (
    <button
      type="button"
      onClick={habis ? undefined : onPilih}
      aria-disabled={habis ? true : undefined}
      className={cx(
        'relative isolate flex min-w-0 flex-col justify-between rounded-ubin px-2.5 py-[9px] text-left',
        // isi: tinggi mengikuti baris grid; ubin jadi container supaya foto dan teks menyesuaikan ukurannya.
        isi ? 'h-full min-h-0 [container-type:size]' : tambahan ? 'h-14' : hp ? 'h-[104px]' : 'h-24',
        habis
          ? 'cursor-default border-[1.5px] border-dashed border-habis-garis bg-white text-habis-teks'
          : cx('border-2 bg-permukaan', aktif ? 'border-tinta' : 'border-permukaan'),
      )}
    >
      {!habis && (
        <Image
          src={fotoMenu(menu.slug)}
          alt=""
          width={ukuranFoto}
          height={ukuranFoto}
          unoptimized
          className={cx(
            'absolute right-1 bottom-1 block rounded-tombol object-cover',
            // Foto mengikuti ukuran ubin: 52 px di 1280 × 800, mengecil di ubin sempit atau pendek, membesar di desktop.
            isi && (tambahan ? 'size-[min(44px,calc(100cqh+10px),34cqw)] 2xl:size-[min(64px,calc(100cqh+10px),34cqw)]' : 'size-[min(52px,calc(70cqh+4px),54cqw)] 2xl:size-[min(88px,calc(70cqh+4px),54cqw)]'),
          )}
          style={isi ? undefined : { width: ukuranFoto, height: ukuranFoto }}
        />
      )}
      {/* Nama aksesibel dibentuk dari teks yang terlihat (WCAG 2.5.3): "Alpukat, 15.000, 1 di keranjang". */}
      <span className="relative z-10 text-base leading-[17px] font-bold @max-[112px]:text-[15px] @max-[112px]:leading-4">
        {menu.nama}
        <span className="sr-only">, </span>
      </span>
      <span className="relative z-10 text-[15px] leading-[17px] font-medium @max-[112px]:text-sm">
        {habis ? `${namaBahan[habis]} habis` : angka(harga)}
        {jumlah > 0 && !habis && <span className="sr-only">, {jumlah} di keranjang</span>}
      </span>
      {jumlah > 0 && !habis && (
        <span aria-hidden="true" className="absolute -top-2 -right-1.5 flex h-6 min-w-6 items-center justify-center rounded-full bg-tinta px-1.5 text-sm font-bold text-white">
          {jumlah}
        </span>
      )}
    </button>
  )
}
