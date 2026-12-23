'use client'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/lib/db'
import { buatLaporan } from '@/lib/laporan'
import { rp } from '@/lib/format'
import { formatJam, formatTanggal, tanggalJakarta } from '@/lib/waktu'
import { useSekarang, useShiftTerbuka, useTablet } from '@/lib/hooks'
import { cx } from '@/lib/cx'
import { TautanTombol } from '@/components/ui/Tombol'
import { KepalaHP } from '@/components/kasir/NavHP'
import { Angka } from '@/components/laporan/LayarLaporan'

const TAUTAN = [
  { href: '/kasir/laporan', judul: 'Laporan lengkap', isi: 'Hari ini, 7 hari, atau tanggal lain. Ekspor CSV.' },
  { href: '/owner/menu', judul: 'Menu dan harga', isi: 'Tambah menu, ubah harga dan foto, atur bahan dan topping.' },
  { href: '/owner/data', judul: 'Data dan pengaturan', isi: 'Cadangan, pulihkan, CSV, reset, dan pengaturan cetak.' },
] as const

/** Ringkasan owner: angka hari ini, status shift, dan jalan pintas. */
export function LayarRingkasan() {
  const tablet = useTablet()
  const shift = useShiftTerbuka()
  const kini = useSekarang(60_000)
  const s = shift && shift !== 'memuat' ? shift : undefined
  const tanggal = s?.tanggal ?? tanggalJakarta(kini)
  const lap = useLiveQuery(async () => buatLaporan(await db().transaksi.where('tanggal').equals(tanggal).toArray(), { per: 'jam' }), [tanggal])
  if (tablet === null || shift === 'memuat' || !lap) return null

  const status = (
    <section aria-label="Shift" className={cx('flex items-center gap-4 rounded-ubin bg-permukaan', tablet ? 'p-5' : 'flex-col items-stretch p-4')}>
      <div className="min-w-0 flex-1">
        <div className="text-[17px] text-teks-kedua">Shift</div>
        <div className={cx('font-extrabold', tablet ? 'text-2xl' : 'text-xl')}>{s ? `${s.kasir}, shift ${s.urutan}, sejak ${formatJam(s.dibukaPada)}` : 'Belum ada shift terbuka.'}</div>
      </div>
      {s ? (
        <TautanTombol href="/kasir" ukuran="lg">
          Ke kasir
        </TautanTombol>
      ) : (
        <TautanTombol href="/kasir/buka-shift" varian="utama" ukuran="lg">
          Buka shift
        </TautanTombol>
      )}
    </section>
  )

  const angka = (
    <div className={tablet ? 'flex items-end gap-10 xl:gap-14' : 'flex flex-col gap-3'}>
      <Angka label="Penjualan" nilai={rp(lap.penjualan)} besar tablet={tablet} />
      <div className={tablet ? 'contents' : 'grid grid-cols-3 gap-2'}>
        <Angka label="Transaksi" nilai={String(lap.transaksi)} tablet={tablet} />
        <Angka label="Gelas" nilai={String(lap.gelas)} tablet={tablet} />
        <Angka label="Dibatalkan" nilai={String(lap.dibatalkan.jumlah)} tablet={tablet} />
      </div>
    </div>
  )

  const tautan = (
    <nav aria-label="Jalan pintas" className={cx('grid gap-3', tablet ? 'grid-cols-3' : 'grid-cols-1')}>
      {TAUTAN.map((t) => (
        <TautanTombol key={t.href} href={t.href} className="h-auto! flex-col items-start! justify-start! gap-1 px-5! py-4 text-left whitespace-normal!">
          <span className="text-lg font-extrabold">{t.judul}</span>
          <span className="text-[15px] leading-5 font-medium text-teks-kedua">{t.isi}</span>
        </TautanTombol>
      ))}
    </nav>
  )

  if (tablet)
    return (
      <main className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-7 pt-[18px] pb-6">
        <div>
          <h1 className="text-[28px] font-extrabold">Ringkasan hari ini</h1>
          <p className="text-[17px] text-teks-kedua">{formatTanggal(tanggal)}</p>
        </div>
        {angka}
        {status}
        {tautan}
      </main>
    )
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <KepalaHP judul="Owner" />
      <main className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-4 pb-5">
        <p className="text-base text-teks-kedua">{formatTanggal(tanggal)}</p>
        {angka}
        {status}
        {tautan}
      </main>
    </div>
  )
}
