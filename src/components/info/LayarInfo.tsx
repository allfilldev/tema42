'use client'
import { useRouter } from 'next/navigation'
import { kunciLayar } from '@/lib/kunci'
import { useAkunMasuk, useShiftTerbuka, useTablet } from '@/lib/hooks'
import { cx } from '@/lib/cx'
import { Ikon } from '@/components/Ikon'
import { ShowcaseCTA } from '@/components/ShowcaseCTA'
import { TautanTombol, Tombol } from '@/components/ui/Tombol'
import { KepalaHP } from '@/components/kasir/NavHP'
import { bukaLayarPembeli } from '@/components/antrian/useSaluranKasir'

const PERLU_DIKETAHUI = [
  'QRIS dikonfirmasi kasir, bukan otomatis.',
  'Pesanan ojol diketik manual.',
  'Cetak lewat dialog browser.',
  'Bahan habis ditandai manual.',
  'Stamp hanya berlaku di perangkat ini.',
  'PIN bukan pengaman data.',
]

/**
 * Info (PRD 5.15, canvas Tuang-Info dan Tuang-HP-Info): layar antrian, Kunci, Tutup shift.
 * Data dan pengaturan pindah ke panel owner (/owner/data, Milestone 4); owner mendapat tautannya di sini.
 */
export function LayarInfo() {
  const tablet = useTablet()
  const router = useRouter()
  const shift = useShiftTerbuka()
  const akun = useAkunMasuk()
  if (tablet === null || !akun || akun === 'memuat') return null
  const adaShift = shift !== undefined && shift !== 'memuat'
  const owner = akun.role === 'owner'

  const kunci = () => {
    kunciLayar()
    router.replace('/')
  }

  const tombolShift = (
    <div className="flex gap-2">
      <Tombol ikon={<Ikon nama="kunci" ukuran={20} />} className={cx('flex-1', tablet ? 'h-16 text-lg' : 'h-14 text-[17px]')} onClick={kunci}>
        Kunci
      </Tombol>
      {adaShift ? (
        <TautanTombol href="/kasir/tutup-shift" varian="gelap" className={cx('flex-1 text-white!', tablet ? 'h-16 text-lg' : 'h-14 text-[17px]')}>
          Tutup shift
        </TautanTombol>
      ) : (
        <TautanTombol href="/kasir/buka-shift" varian="utama" className={cx('flex-1', tablet ? 'h-16 text-lg' : 'h-14 text-[17px]')}>
          Buka shift
        </TautanTombol>
      )}
    </div>
  )

  const keData = owner && (
    <TautanTombol href="/owner/data" className="h-auto! flex-col items-start! justify-start! gap-1 px-5! py-4 text-left whitespace-normal!">
      <span className="text-lg font-extrabold">Data dan pengaturan</span>
      <span className="text-[15px] leading-5 font-medium text-teks-kedua">Cadangan, pulihkan, CSV, reset, dan pengaturan cetak ada di panel owner.</span>
    </TautanTombol>
  )

  const perlu = (
    <ul className={cx('list-disc pl-5', tablet ? 'flex flex-col gap-2 text-[17px] leading-6' : 'mt-2 text-base leading-7')}>
      {PERLU_DIKETAHUI.map((x) => (
        <li key={x}>{x}</li>
      ))}
    </ul>
  )

  if (tablet)
    return (
      <main className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_300px] gap-7 overflow-y-auto px-7 py-5 xl:grid-cols-[minmax(0,1fr)_340px] xl:gap-9">
        <section className="flex max-w-[560px] flex-col">
          <h1 className="text-2xl leading-[30px] font-extrabold">Layar dan shift</h1>
          <div className="flex flex-col gap-2.5 pt-[18px]">
            <Tombol ukuran="lg" onClick={bukaLayarPembeli}>
              Buka layar antrian
            </Tombol>
            <p className="text-base leading-[22px] text-teks-kedua">Butuh laptop atau PC dengan dua monitor, di browser yang sama. Di tablet, nomor besar tampil saat Panggil.</p>
          </div>
          {keData && <div className="pt-6">{keData}</div>}
          <div className="min-h-4 flex-1" />
          {tombolShift}
        </section>
        <aside className="flex flex-col gap-4">
          <h2 className="text-2xl leading-[30px] font-extrabold">Yang perlu diketahui</h2>
          {perlu}
          <div className="flex-1" />
          <ShowcaseCTA varian="info" />
        </aside>
      </main>
    )

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <KepalaHP judul="Info" />
      <main className="flex min-h-0 flex-1 flex-col gap-7 overflow-y-auto px-4 pb-5">
        {tombolShift}
        {keData}
        <section>
          <h2 className="pb-2 text-[21px] leading-[27px] font-extrabold">Layar antrian</h2>
          <p className="text-[15px] leading-5 text-teks-kedua">Layar antrian dibuka dari laptop atau PC dengan dua monitor. Di HP, nomor besar tampil saat Panggil.</p>
        </section>
        <section>
          <h2 className="text-[21px] leading-[27px] font-extrabold">Yang perlu diketahui</h2>
          {perlu}
        </section>
        <ShowcaseCTA varian="info" className="p-5" />
      </main>
    </div>
  )
}
