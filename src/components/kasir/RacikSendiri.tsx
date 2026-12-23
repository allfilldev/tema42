'use client'
import { namaBahan, racik, teksPilihBuah, type Kanal } from '@/lib/katalog'
import { FotoBahan } from '@/components/Foto'
import { harga, hargaBuah } from '@/lib/harga'
import { angka, rp } from '@/lib/format'
import { cx } from '@/lib/cx'
import { GelasIlustrasi, gelasKosong, warnaGelas } from '@/components/GelasIlustrasi'
import { Tombol } from '@/components/ui/Tombol'
import type { BahanId } from '@/lib/tipe'

/** Daftar buah racik. Buah yang habis tidak ditampilkan; setelah 3, buah lain nonaktif (PRD 5.4). */
export function PilihBuah({ pilih, habis, onUbah, hp = false }: { pilih: BahanId[]; habis: readonly BahanId[]; onUbah: (p: BahanId[]) => void; hp?: boolean }) {
  const penuh = pilih.length >= racik().maks
  return (
    <div role="group" aria-label="Buah racik" className={hp ? 'col-span-full grid grid-cols-2 gap-x-2 gap-y-2.5 sm:grid-cols-3 md:grid-cols-4' : 'grid grid-cols-5 gap-2.5'}>
      {racik().buah
        .filter((b) => !habis.includes(b.id))
        .map((b) => {
          const on = pilih.includes(b.id)
          const mati = penuh && !on
          return (
            <button
              key={b.id}
              type="button"
              aria-pressed={on}
              disabled={mati}
              onClick={() => onUbah(on ? pilih.filter((x) => x !== b.id) : [...pilih, b.id])}
              className={cx(
                'flex min-w-0 rounded-ubin border-2 text-left',
                hp ? 'h-18 items-center gap-2 px-2' : 'h-44 flex-col justify-between p-3.5',
                on ? 'border-tinta bg-permukaan' : mati ? 'border-permukaan bg-white text-habis-teks' : 'border-permukaan bg-permukaan',
              )}
            >
              <FotoBahan id={b.id} ukuran={hp ? 50 : 98} className={hp ? '' : '-mt-1.5 -ml-1.5'} />
              <span className="min-w-0">
                <span className={cx('block font-bold', hp ? 'text-[17px] leading-5' : 'text-xl leading-6')}>{namaBahan(b.id)}</span>
                <span className={hp ? 'text-[15px]' : 'text-base'}>{angka(b.harga)}</span>
              </span>
            </button>
          )
        })}
    </div>
  )
}

export function ringkasRacik(pilih: BahanId[], kanal: Kanal) {
  return {
    judul: pilih.length ? 'Racik ' + pilih.map((b) => namaBahan(b)).join(' + ') : teksPilihBuah(),
    hitung: [`Dasar ${angka(racik().dasar)}`, ...pilih.map((b) => `${namaBahan(b)} ${angka(hargaBuah(b))}`)].join('  +  '),
    harga: harga({ menu: 'racik', buah: pilih, besar: false, topping: [] }, kanal),
    warna: pilih.length ? warnaGelas(pilih, { es: 'normal' }) : gelasKosong,
    belum: pilih.length < racik().min,
    teks: pilih.length < racik().min ? `Pilih minimal ${racik().min} buah` : pilih.length === racik().maks ? `Tambah gelas, ${racik().maks} buah` : 'Tambah gelas',
  }
}

/** Panel bawah tablet saat Racik: harga berjalan ditulis lengkap (PRD 5.4). */
export function RingkasRacik({ pilih, kanal, onTambah }: { pilih: BahanId[]; kanal: Kanal; onTambah: () => void }) {
  const r = ringkasRacik(pilih, kanal)
  return (
    <div className="flex h-[190px] items-center gap-6">
      <div className="w-[84px]">
        <GelasIlustrasi warna={r.warna} lebar={80} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-2xl leading-[30px] font-extrabold">{r.judul}</div>
        <div className="text-[17px] leading-6 whitespace-pre-wrap text-teks-kedua">{r.hitung}</div>
        <div aria-live="polite" className="text-[32px] leading-10 font-extrabold">
          {rp(r.harga)}
        </div>
        {pilih.length >= racik().maks && <div className="text-base text-teks-kedua">Maksimal {racik().maks} buah.</div>}
      </div>
      <Tombol varian="utama" disabled={r.belum} onClick={onTambah} className="h-18 min-w-60 text-xl">
        {r.teks}
      </Tombol>
    </div>
  )
}
