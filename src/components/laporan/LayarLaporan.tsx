'use client'
import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { warnaBahan } from '@/content/menu'
import { db } from '@/lib/db'
import { buatLaporan, type Laporan } from '@/lib/laporan'
import { angka, ribuan, rp } from '@/lib/format'
import { formatRentang, formatTanggal, formatTanggalBulan, formatTanggalPendek, formatTanggalTanpaTahun, tambahHari, tanggalJakarta } from '@/lib/waktu'
import { useSekarang, useShiftTerbuka, useTablet } from '@/lib/hooks'
import { cx } from '@/lib/cx'
import { toastGagal, useUi } from '@/store/ui'
import { unduhCsv } from '@/lib/aksiData'
import { TigaGelas } from '@/components/GelasIlustrasi'
import { Dialog } from '@/components/ui/Dialog'
import { Sheet } from '@/components/ui/Sheet'
import { Tombol, kelasTombol } from '@/components/ui/Tombol'
import { KepalaHP } from '@/components/kasir/NavHP'

type Rentang = { jenis: 'hari' } | { jenis: '7hari' } | { jenis: 'tanggal'; tanggal: string }

const WARNA_LAPORAN_KOSONG: [string, string, string] = [warnaBahan.jambu, warnaBahan.mangga, warnaBahan.naga]
const dua = (n: number) => String(n).padStart(2, '0')

/** Tanggal usaha di rentang, dari yang paling lama. */
function daftarTanggal(r: Rentang, hariIni: string): string[] {
  if (r.jenis === 'hari') return [hariIni]
  if (r.jenis === 'tanggal') return [r.tanggal]
  return Array.from({ length: 7 }, (_, i) => tambahHari(hariIni, i - 6))
}

function useLaporan(r: Rentang, hariIni: string | undefined) {
  const kunci = hariIni ? daftarTanggal(r, hariIni).join(',') : ''
  return useLiveQuery(async () => {
    if (!hariIni) return undefined
    const tanggal = kunci.split(',')
    const [transaksi, shift] = await Promise.all([db().transaksi.where('tanggal').anyOf(tanggal).toArray(), db().shift.where('tanggal').anyOf(tanggal).toArray()])
    return buatLaporan(transaksi, { per: r.jenis === '7hari' ? 'hari' : 'jam', tanggal, shift, labelTanggal: formatTanggalPendek })
  }, [kunci, r.jenis])
}

/** Laporan per hari, 7 hari, atau tanggal pilihan, berdasarkan tanggal usaha (PRD 5.15, canvas Tuang-Laporan). */
export function LayarLaporan() {
  const tablet = useTablet()
  const shift = useShiftTerbuka()
  const toast = useUi((s) => s.tampilkanToast)
  const [rentang, setRentang] = useState<Rentang>({ jenis: 'hari' })
  const [pilih, setPilih] = useState(false)
  const kini = useSekarang(60_000)
  const hariIni = shift === 'memuat' ? undefined : (shift?.tanggal ?? tanggalJakarta(kini))
  const lap = useLaporan(rentang, hariIni)

  if (tablet === null || !hariIni || !lap) return null
  const tanggal = daftarTanggal(rentang, hariIni)
  const kosong = lap.transaksi === 0
  const ekspor = () =>
    unduhCsv('transaksi', tanggal)
      .then((n) => n && toast(`CSV transaksi diunduh, ${n} transaksi.`))
      .catch(toastGagal)

  const tombolRentang = (
    <>
      <button type="button" aria-pressed={rentang.jenis === 'hari'} onClick={() => setRentang({ jenis: 'hari' })} className={pilihan(rentang.jenis === 'hari', tablet)}>
        Hari ini
      </button>
      <button type="button" aria-pressed={rentang.jenis === '7hari'} onClick={() => setRentang({ jenis: '7hari' })} className={pilihan(rentang.jenis === '7hari', tablet)}>
        7 hari
      </button>
      <button type="button" aria-pressed={rentang.jenis === 'tanggal'} onClick={() => setPilih(true)} className={pilihan(rentang.jenis === 'tanggal', tablet, 'flex-[1.2]')}>
        {rentang.jenis === 'tanggal' ? formatTanggalBulan(rentang.tanggal) : 'Pilih tanggal'}
      </button>
    </>
  )

  const isiKosong = (
    <div className={cx('flex flex-1 flex-col items-center justify-center gap-2 px-6 text-center', !tablet && 'pb-10')}>
      <TigaGelas lebar={tablet ? 330 : 250} warna={WARNA_LAPORAN_KOSONG} />
      <h2 className={cx('mt-5 font-extrabold text-balance', tablet ? 'text-[34px] leading-10' : 'text-[27px] leading-[33px]')}>
        {rentang.jenis === '7hari' ? 'Belum ada penjualan di 7 hari ini.' : 'Belum ada penjualan di tanggal ini.'}
      </h2>
      <p className="mb-4 text-[17px] leading-6 text-teks-kedua">{tanggal.length > 1 ? formatRentang(tanggal[0], tanggal[tanggal.length - 1]) : formatTanggal(tanggal[0])}</p>
      <Tombol varian="utama" className={tablet ? 'h-17 px-8 text-xl' : 'h-15 px-7 text-[19px]'} onClick={() => setPilih(true)}>
        Pilih tanggal lain
      </Tombol>
    </div>
  )

  const dialog = pilih && (
    <PilihTanggal
      tablet={tablet}
      hariIni={hariIni}
      terpilih={rentang.jenis === 'tanggal' ? rentang.tanggal : undefined}
      onPilih={(t) => {
        setRentang(t === hariIni ? { jenis: 'hari' } : { jenis: 'tanggal', tanggal: t })
        setPilih(false)
      }}
      onTutup={() => setPilih(false)}
    />
  )

  if (tablet)
    return (
      <main className="flex min-h-0 flex-1 flex-col gap-[clamp(10px,2dvh,16px)] overflow-y-auto px-7 pt-[18px] pb-4">
        <div className="flex shrink-0 items-center gap-2">
          <h1 className="flex-1 text-[28px] font-extrabold">Laporan</h1>
          {tombolRentang}
          {!kosong && (
            <Tombol className="ml-4" onClick={ekspor}>
              Ekspor CSV
            </Tombol>
          )}
        </div>
        {kosong ? isiKosong : <IsiLaporan lap={lap} tablet per={rentang.jenis === '7hari' ? 'hari' : 'jam'} />}
        {dialog}
      </main>
    )

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <KepalaHP judul="Laporan" />
      <div role="group" aria-label="Rentang" className="flex shrink-0 gap-1.5 px-4">
        {tombolRentang}
      </div>
      {kosong ? (
        isiKosong
      ) : (
        <main className="flex min-h-0 flex-1 flex-col gap-[18px] overflow-y-auto px-4 pt-[18px] pb-5">
          <IsiLaporan lap={lap} tablet={false} per={rentang.jenis === '7hari' ? 'hari' : 'jam'} />
          <Tombol ukuran="lg" className="shrink-0" onClick={ekspor}>
            Ekspor CSV
          </Tombol>
        </main>
      )}
      {dialog}
    </div>
  )
}

const pilihan = (on: boolean, tablet: boolean, extra?: string) =>
  kelasTombol(on ? 'gelap' : 'garis', 'md', cx(on && 'border-0', !tablet && cx('flex-1 px-0', extra)))

function Angka({ label, nilai, besar, redup, tablet }: { label: string; nilai: string; besar?: boolean; redup?: boolean; tablet: boolean }) {
  return (
    <div className="min-w-0">
      <div className={cx('text-teks-kedua', tablet || besar ? 'text-[17px]' : 'text-base')}>{label}</div>
      <div className={cx('font-black whitespace-nowrap', besar ? (tablet ? 'text-[clamp(44px,4.6vw,60px)] leading-16' : 'text-[clamp(38px,13vw,52px)] leading-[58px]') : redup ? cx('font-extrabold text-teks-kedua', tablet ? 'text-[26px] leading-11' : 'text-xl leading-[34px]') : tablet ? 'text-[40px] leading-11' : 'text-[30px] leading-[34px]')}>
        {nilai}
      </div>
    </div>
  )
}

/** Baris dengan batang horizontal (Kanal, Cara bayar). */
function Batang({ nama, nilai, maks, tablet }: { nama: string; nilai: number; maks: number; tablet: boolean }) {
  const lebar = maks > 0 ? Math.max(0, (nilai / maks) * 100) : 0
  return (
    <div className={cx('flex flex-col', tablet && 'gap-1.5')}>
      <div className={cx('flex items-center justify-between', tablet ? 'text-lg leading-[22px]' : 'text-[17px] leading-[22px]')}>
        <span className="font-bold">{nama}</span>
        <span>{ribuan(nilai)}</span>
      </div>
      <div className={cx('rounded-[3px] bg-permukaan', tablet ? 'h-2.5' : 'mt-1 h-2 rounded-[4px]')}>
        <div className={cx('rounded-[inherit] bg-tinta', tablet ? 'h-2.5' : 'h-2')} style={{ width: `${lebar.toFixed(1)}%` }} />
      </div>
    </div>
  )
}

function Grafik({ lap, tablet, per }: { lap: Laporan; tablet: boolean; per: 'jam' | 'hari' }) {
  const maks = Math.max(...lap.grafik.map((g) => g.nilai), 1)
  const tinggi = tablet ? 132 : 120
  const ramai = lap.palingRamai
  const teksRamai = ramai && (per === 'jam' ? `Paling ramai ${dua(Number(ramai.kunci))}.00 sampai ${dua(Number(ramai.kunci) + 1)}.00` : `Paling ramai ${formatTanggalTanpaTahun(ramai.kunci)}`)
  const judul = per === 'jam' ? 'Penjualan per jam, ribu rupiah' : 'Penjualan per hari, ribu rupiah'
  return (
    <section aria-label={judul} className={cx('shrink-0 border-t border-garis', tablet ? 'pt-3.5' : 'pt-4')}>
      {tablet ? (
        <div className="flex items-center justify-between text-lg">
          <h2 className="text-lg font-extrabold">{judul}</h2>
          <span>{teksRamai}</span>
        </div>
      ) : (
        <>
          <h2 className="text-[19px] leading-6 font-extrabold">{judul}</h2>
          <div className="text-base leading-[22px] text-teks-kedua">{teksRamai}</div>
        </>
      )}
      <div
        className={cx('grid items-end', tablet ? 'mt-2 h-[184px] gap-3' : 'mt-3 gap-[5px]')}
        style={{ gridTemplateColumns: `repeat(${lap.grafik.length}, minmax(0, 1fr))` }}
      >
        {lap.grafik.map((g) => {
          const puncak = ramai?.kunci === g.kunci
          return (
            <div key={g.kunci} className={cx('flex min-w-0 flex-col items-center', tablet ? 'gap-1' : 'gap-[3px]')}>
              <span className={cx(tablet ? 'text-[15px] leading-[18px]' : 'text-[13px] leading-4', puncak ? 'font-extrabold' : 'font-medium')}>{Math.round(g.nilai / 1000)}</span>
              <span
                className={cx('w-full', tablet ? 'rounded-t-[4px]' : 'rounded-t-[3px]', puncak ? 'bg-tinta' : 'bg-batang')}
                style={{ height: Math.round((g.nilai / maks) * tinggi) }}
              />
              <span className={cx('whitespace-nowrap text-teks-kedua', tablet ? 'text-[15px] leading-[18px]' : 'text-sm leading-[17px]', per === 'hari' && !tablet && 'text-xs')}>{g.label}</span>
            </div>
          )
        })}
      </div>
    </section>
  )
}

function IsiLaporan({ lap, tablet, per }: { lap: Laporan; tablet: boolean; per: 'jam' | 'hari' }) {
  const kanal = lap.kanal
  const maksKanal = Math.max(...kanal.map((k) => k.nilai), 0)
  const bayar = [
    { nama: 'QRIS', nilai: lap.bayar.qris },
    { nama: 'Tunai', nilai: lap.bayar.tunai },
    { nama: 'Lewat aplikasi', nilai: lap.bayar.aplikasi },
  ].sort((a, b) => b.nilai - a.nilai)
  const maksBayar = Math.max(...bayar.map((b) => b.nilai), 0)
  const selisih = lap.selisihKas === undefined ? 'Belum tutup' : rp(lap.selisihKas)
  const catatan = [
    lap.dibatalkan.jumlah ? `${lap.dibatalkan.jumlah} dibatalkan, ${rp(lap.dibatalkan.nominal)}.` : 'Tidak ada yang dibatalkan.',
    lap.diganti.jumlah ? `${lap.diganti.jumlah} menu diganti${lap.diganti.kembali ? `, kembali ${rp(lap.diganti.kembali)}` : ''}.` : '',
  ]
    .filter(Boolean)
    .join(' ')
  const judul = tablet ? 'text-lg font-extrabold' : 'text-[19px] leading-6 font-extrabold'
  const bagian = cx('flex flex-col', tablet ? 'gap-3' : 'gap-3 border-t border-garis pt-4')

  const kanalEl = (
    <div className={bagian}>
      <h2 className={judul}>Kanal</h2>
      {kanal.map((k) => (
        <Batang key={k.id} nama={k.id === 'ambil' ? 'Ambil langsung' : k.nama} nilai={k.nilai} maks={maksKanal} tablet={tablet} />
      ))}
      <p className="text-[15px] leading-5 text-teks-kedua">Ojol belum dipotong komisi aplikasi.</p>
    </div>
  )
  const bayarEl = (
    <div className={bagian}>
      <h2 className={judul}>Cara bayar</h2>
      {bayar.map((b) => (
        <Batang key={b.nama} nama={b.nama} nilai={b.nilai} maks={maksBayar} tablet={tablet} />
      ))}
      {lap.tunaiDikembalikan > 0 && <p className="text-[15px] leading-5 text-teks-kedua">Tunai sudah dikurangi {angka(lap.tunaiDikembalikan)} yang dikembalikan.</p>}
    </div>
  )
  const terlarisEl = (
    <div className={cx('flex flex-col', tablet ? 'gap-[7px]' : 'gap-2 border-t border-garis pt-4')}>
      <h2 className={cx(judul, tablet && 'mb-1')}>Terlaris</h2>
      {lap.terlaris.slice(0, 4).map((m) => (
        <div key={m.nama} className={cx('flex items-start justify-between gap-3 text-[17px]', tablet ? 'leading-[22px]' : 'leading-6')}>
          <span className="min-w-0">{m.nama}</span>
          <span className="font-bold whitespace-nowrap">{m.jumlah} gelas</span>
        </div>
      ))}
      <div className={cx(tablet ? 'border-t border-garis pt-2 text-[17px] leading-[22px]' : 'text-[15px] leading-5 text-teks-kedua')}>
        Reguler {lap.reguler}, Besar {lap.besar}, Tambahan {lap.tambahan}
      </div>
    </div>
  )

  const angkaEl = tablet ? (
    <div className="flex shrink-0 items-end gap-10 xl:gap-14">
      <Angka label="Penjualan" nilai={rp(lap.penjualan)} besar tablet />
      <Angka label="Transaksi" nilai={String(lap.transaksi)} tablet />
      <Angka label="Gelas" nilai={String(lap.gelas)} tablet />
      <Angka label="Selisih kas" nilai={selisih} redup={lap.selisihKas === undefined} tablet />
    </div>
  ) : (
    <div className="shrink-0">
      <Angka label="Penjualan" nilai={rp(lap.penjualan)} besar tablet={false} />
      <div className="mt-3 grid grid-cols-[repeat(3,auto)] justify-between gap-2">
        <Angka label="Transaksi" nilai={String(lap.transaksi)} tablet={false} />
        <Angka label="Gelas" nilai={String(lap.gelas)} tablet={false} />
        <Angka label="Selisih kas" nilai={selisih} redup={lap.selisihKas === undefined} tablet={false} />
      </div>
    </div>
  )

  if (tablet)
    return (
      <>
        {angkaEl}
        <Grafik lap={lap} tablet per={per} />
        <section className="grid flex-1 grid-cols-3 gap-8 border-t border-garis pt-3.5 xl:gap-11">
          {kanalEl}
          {bayarEl}
          {terlarisEl}
        </section>
        <div className="flex shrink-0 items-center justify-between gap-4 border-t border-garis pt-3 text-base">
          <span>{catatan}</span>
          <span className="text-teks-kedua">Dihitung dari data di perangkat ini.</span>
        </div>
      </>
    )
  return (
    <>
      {angkaEl}
      <Grafik lap={lap} tablet={false} per={per} />
      {kanalEl}
      {bayarEl}
      {terlarisEl}
      <div className="border-t border-garis pt-3.5 text-base leading-[22px]">
        {catatan}
        <div className="text-[15px] text-teks-kedua">Dihitung dari data di perangkat ini.</div>
      </div>
    </>
  )
}

/** Pilih tanggal usaha: tanggal yang punya shift, atau tanggal lain lewat kalender browser. */
function PilihTanggal({ tablet, hariIni, terpilih, onPilih, onTutup }: { tablet: boolean; hariIni: string; terpilih?: string; onPilih: (t: string) => void; onTutup: () => void }) {
  const ada = useLiveQuery(async () => ((await db().shift.orderBy('tanggal').uniqueKeys()) as string[]).reverse().slice(0, 30), [], [] as string[])
  const [lain, setLain] = useState('')
  const isi = (
    <>
      <div role="group" aria-label="Tanggal dengan shift" className={cx('grid gap-2 overflow-y-auto', tablet ? 'max-h-[400px] grid-cols-3' : 'grid-cols-2')}>
        {ada.map((t) => (
          <button
            key={t}
            type="button"
            aria-pressed={t === terpilih}
            onClick={() => onPilih(t)}
            className={cx(
              'h-15 shrink-0 rounded-tombol px-3 text-left text-[17px] leading-5 font-bold',
              t === terpilih ? 'border-2 border-tinta bg-permukaan' : 'border-[1.5px] border-tepi bg-white',
            )}
          >
            {t === hariIni ? 'Hari ini' : formatTanggalBulan(t)}
            <span className="block text-[15px] font-medium text-teks-kedua">{formatTanggal(t).split(',')[0]}</span>
          </button>
        ))}
      </div>
      <div className="flex gap-2">
        <input
          type="date"
          aria-label="Tanggal lain"
          max={hariIni}
          value={lain}
          onChange={(e) => setLain(e.target.value)}
          className="h-14 min-w-0 flex-1 rounded-tombol border-[1.5px] border-tepi bg-white px-3.5 text-lg font-semibold"
        />
        <Tombol varian="utama" ukuran="lg" disabled={!lain} onClick={() => lain && onPilih(lain)}>
          Lihat
        </Tombol>
      </div>
    </>
  )
  return tablet ? (
    <Dialog judul="Pilih tanggal" onTutup={onTutup} className="w-[620px]">
      {isi}
    </Dialog>
  ) : (
    <Sheet label="Pilih tanggal" onTutup={onTutup}>
      <h2 className="text-2xl font-extrabold">Pilih tanggal</h2>
      {isi}
    </Sheet>
  )
}
