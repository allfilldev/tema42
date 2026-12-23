'use client'
import Image from 'next/image'
import { fotoBahan, KATEGORI, MENU, type KategoriId } from '@/content/menu'
import { harga } from '@/lib/harga'
import { habisMenu } from '@/lib/bahan'
import { cx } from '@/lib/cx'
import type { Kanal } from '@/content/usaha'
import type { BahanId, GelasDraf } from '@/lib/tipe'
import { UbinMenu } from './UbinMenu'

interface Props {
  kanal: Kanal
  habis: readonly BahanId[]
  gelas: readonly GelasDraf[]
  aktif?: GelasDraf
  onTambah: (slug: string) => void
  onRacik: () => void
}

const hargaUbin = (slug: string, kanal: Kanal) => harga({ menu: slug, besar: false, topping: [] }, kanal)

/** Ubin Racik sendiri: gelap, dua kolom, tiga foto buah (canvas). */
export function UbinRacik({ onPilih, hp = false }: { onPilih: () => void; hp?: boolean }) {
  if (hp)
    return (
      <button type="button" onClick={onPilih} className="col-span-full flex h-14 items-center justify-between rounded-ubin bg-tinta pr-3 pl-4 text-lg font-extrabold text-white">
        Racik sendiri
        <span aria-hidden="true" className="flex gap-0.5">
          {(['mangga', 'stroberi', 'naga'] as const).map((b) => (
            <Image key={b} src={fotoBahan(b)} alt="" width={44} height={44} unoptimized />
          ))}
        </span>
      </button>
    )
  return (
    <button type="button" onClick={onPilih} className="relative col-span-2 flex h-full min-h-0 flex-col justify-between rounded-ubin bg-tinta px-3.5 py-2.5 text-left text-white [container-type:size]">
      <span className="relative z-10 text-xl leading-6 font-extrabold @max-[200px]:text-lg">Racik sendiri</span>
      <span className="relative z-10 text-[15px] leading-5 @max-[200px]:pr-11 @max-[200px]:text-sm">Pilih 2 atau 3 buah</span>
      {/* Di ubin sempit cukup dua buah di kanan bawah, supaya teks tidak tertutup. */}
      <span aria-hidden="true" className="absolute right-1 bottom-1 flex">
        <Image src={fotoBahan('mangga')} alt="" width={54} height={54} unoptimized className="size-[min(54px,calc(70cqh+2px))] @max-[200px]:hidden" />
        <Image src={fotoBahan('naga')} alt="" width={54} height={54} unoptimized className="size-[min(54px,calc(70cqh+2px))] @max-[200px]:size-[min(44px,46cqh)]" />
      </span>
      <Image src={fotoBahan('stroberi')} alt="" width={52} height={52} unoptimized className="absolute top-0.5 right-[31px] size-[min(52px,calc(70cqh+2px))] @max-[200px]:hidden" />
    </button>
  )
}

/** Grid tablet: satu baris per kategori, enam kolom, Tambahan empat kolom (PRD 5.3). */
export function GridMenu({ kanal, habis, gelas, aktif, onTambah, onRacik }: Props) {
  return (
    // Di 1280 × 800 tinggi baris = canvas (96 dan 56). Di layar lebih tinggi, baris ikut membesar.
    <div className="flex h-full flex-col gap-2 px-5 pt-4">
      {KATEGORI.map((k) => (
        <section
          key={k.id}
          aria-label={k.nama}
          // Baris boleh mengecil (min 72 dan 48) supaya grid tetap muat di layar yang lebih pendek dari 800 px.
          className={cx(
            'grid max-h-44 grid-cols-[68px_minmax(0,1fr)] items-stretch gap-2 xl:grid-cols-[76px_minmax(0,1fr)]',
            k.id === 'tambahan' ? 'min-h-12 flex-[0.58_1_56px]' : 'min-h-18 flex-[1_1_96px]',
          )}
        >
          <h2 className="pt-[9px] text-[15px] leading-[19px] font-bold xl:text-base">{k.nama}</h2>
          <div className={cx('grid auto-rows-[minmax(0,1fr)] gap-2', k.id === 'tambahan' ? 'grid-cols-4' : 'grid-cols-6')}>
            {MENU.filter((m) => m.kategori === k.id).map((m) => {
              const h = habisMenu(m, habis)
              return (
                <UbinMenu
                  key={m.slug}
                  menu={m}
                  harga={hargaUbin(m.slug, kanal)}
                  jumlah={gelas.filter((g) => g.menu === m.slug).length}
                  aktif={aktif?.menu === m.slug}
                  habis={h}
                  isi
                  onPilih={() => onTambah(m.slug)}
                />
              )
            })}
            {k.id === 'sayur' && <UbinRacik onPilih={onRacik} />}
          </div>
        </section>
      ))}
    </div>
  )
}

/** Tombol kategori HP yang digeser ke samping. */
export function KategoriHP({ nilai, onPilih }: { nilai: KategoriId; onPilih: (k: KategoriId) => void }) {
  return (
    <div role="group" aria-label="Kategori" className="tanpa-scrollbar flex shrink-0 gap-1.5 overflow-x-auto px-3 pb-2.5">
      {KATEGORI.map((k) => (
        <button
          key={k.id}
          type="button"
          aria-pressed={nilai === k.id}
          onClick={() => onPilih(k.id)}
          className={cx('h-12 shrink-0 rounded-tombol border-[1.5px] px-3.5 text-base font-bold', nilai === k.id ? 'border-tinta bg-tinta text-white' : 'border-tepi bg-white')}
        >
          {k.nama}
        </button>
      ))}
    </div>
  )
}

/** Grid HP: menu satu kategori, 2 kolom (3 atau 4 di lebar 640 sampai 1023). */
export function GridMenuHP({ kategori, kanal, habis, gelas, aktif, onTambah, onRacik }: Props & { kategori: KategoriId }) {
  return (
    <div className="grid grid-cols-2 content-start gap-x-2 gap-y-2.5 sm:grid-cols-3 md:grid-cols-4">
      {MENU.filter((m) => m.kategori === kategori).map((m) => (
        <UbinMenu
          key={m.slug}
          hp
          menu={m}
          harga={hargaUbin(m.slug, kanal)}
          jumlah={gelas.filter((g) => g.menu === m.slug).length}
          aktif={aktif?.menu === m.slug}
          habis={habisMenu(m, habis)}
          onPilih={() => onTambah(m.slug)}
        />
      ))}
      {kategori === 'sayur' && <UbinRacik hp onPilih={onRacik} />}
    </div>
  )
}
