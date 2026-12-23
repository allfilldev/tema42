'use client'
import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { usaha } from '@/content/usaha'
import { namaBahan } from '@/content/menu'
import { db } from '@/lib/db'
import { gelasAktif, gelasStiker } from '@/lib/laporan'
import { judulGelas, ringkasKustom } from '@/lib/gelas'
import { labelPesanan } from '@/lib/label'
import { stop } from '@/lib/bahan'
import { nomor as fmtNomor } from '@/lib/format'
import { menitSejak } from '@/lib/waktu'
import { mulaiRacik, sudahDiambil, tandaiGelas } from '@/lib/aksi'
import { useBahanHabis, useSekarang, useShiftTerbuka, useTablet } from '@/lib/hooks'
import { cx } from '@/lib/cx'
import { toastGagal } from '@/store/ui'
import { Ikon } from '@/components/Ikon'
import { TigaGelas, WARNA_KOSONG } from '@/components/GelasIlustrasi'
import { Pita } from '@/components/ui/Pita'
import { TautanTombol, Tombol } from '@/components/ui/Tombol'
import { TombolMenuHP } from '@/components/kasir/NavHP'
import type { BahanId, StatusAntrian, Transaksi } from '@/lib/tipe'
import { panggilPesanan } from './aksiAntrian'
import { bukaLayarPembeli, useLayarTerputus } from './useSaluranKasir'
import { DialogGantiMenu, PitaGantiMenu } from './GantiMenu'
import { DialogCetakStiker } from '@/components/cetak/DialogCetakStiker'

const KELOMPOK: { id: Exclude<StatusAntrian, 'diambil'>; nama: string; kosong: string }[] = [
  { id: 'menunggu', nama: 'Menunggu', kosong: 'Tidak ada pesanan yang menunggu.' },
  { id: 'diracik', nama: 'Diracik', kosong: 'Belum ada yang sedang diracik.' },
  { id: 'siap', nama: 'Siap', kosong: 'Belum ada yang siap diambil.' },
]

const jalankan = (p: Promise<unknown>) => p.catch(toastGagal)

/** Satu pesanan di antrian: satu tombol utama per status (PRD 5.11). */
function KartuPesanan({ t, sekarang, tanggalShift, habis, onStiker }: { t: Transaksi; sekarang: number; tanggalShift?: string; habis: readonly BahanId[]; onStiker: () => void }) {
  const menit = menitSejak(t.dibayarPada, sekarang)
  const lama = menit > usaha.batasTungguMenit && t.antrian !== 'siap'
  const kemarin = !!tanggalShift && t.tanggal !== tanggalShift
  return (
    <article aria-label={`Pesanan ${fmtNomor(t.nomor)}`} className="flex animate-masuk flex-col gap-2.5 border-b border-garis py-4">
      <div className="flex items-center gap-3">
        <span className="text-[44px] leading-11 font-black">{fmtNomor(t.nomor)}</span>
        {kemarin && <span className="self-start pt-1 text-sm font-bold text-ingat">kemarin</span>}
        <span className="min-w-0 flex-1 truncate text-lg leading-[22px] font-bold">{labelPesanan(t)}</span>
        {lama ? (
          <span className="flex items-center gap-1.5 text-base font-bold text-ingat">
            <Ikon nama="jam" />
            {menit} menit<span className="sr-only">, sudah lama menunggu</span>
          </span>
        ) : (
          <span className="text-base text-teks-kedua">{menit} menit</span>
        )}
      </div>
      <div className="flex flex-col">
        {gelasAktif(t).map((g) => {
          const kustom = ringkasKustom(g)
          const b = t.antrian === 'menunggu' ? stop(g, habis)[0] : undefined
          return (
            <button
              key={g.id}
              type="button"
              aria-pressed={g.selesai}
              onClick={() => jalankan(tandaiGelas(t.id, g.id, !g.selesai))}
              className={cx('min-h-12 bg-transparent py-1 text-left text-lg leading-[22px] font-semibold', g.selesai && 'text-teks-kedua line-through')}
            >
              {/* Nama aksesibel dari teks yang terlihat (WCAG 2.5.3); status selesai lewat aria-pressed. */}
              {judulGelas(g)}
              {kustom && (
                <span className="block text-[17px] leading-[21px] font-extrabold text-es-gelap">
                  <span className="sr-only">, </span>
                  {kustom}
                </span>
              )}
              {b && (
                <span className="block text-[17px] leading-[21px] font-bold text-batal">
                  <span className="sr-only">, </span>
                  {namaBahan[b]} habis
                </span>
              )}
            </button>
          )
        })}
        {gelasStiker(t).length > 0 && (
          <button type="button" onClick={onStiker} className="min-h-10 self-start bg-transparent text-[15px] font-bold text-es-gelap underline underline-offset-2">
            Cetak ulang stiker
          </button>
        )}
      </div>
      {t.antrian === 'menunggu' && (
        <Tombol className="h-14 text-[19px]" onClick={() => jalankan(mulaiRacik(t.id))}>
          Mulai racik
        </Tombol>
      )}
      {t.antrian === 'diracik' && (
        <Tombol varian="utama" className="h-16 text-[22px] font-extrabold" onClick={() => panggilPesanan(t.id)}>
          Panggil
        </Tombol>
      )}
      {t.antrian === 'siap' && (
        <div className="flex gap-2">
          <Tombol className="h-14 flex-1 px-0 text-[17px]" onClick={() => panggilPesanan(t.id)}>
            Panggil lagi
          </Tombol>
          <Tombol varian="gelap" className="h-14 flex-1 px-0 text-[17px]" onClick={() => jalankan(sudahDiambil(t.id))}>
            Sudah diambil
          </Tombol>
        </div>
      )}
    </article>
  )
}

function Kosong({ tablet }: { tablet: boolean }) {
  return (
    <div className={cx('flex flex-1 flex-col items-center justify-center text-center', tablet ? 'gap-3' : 'gap-2 px-6 pb-10')}>
      <TigaGelas lebar={tablet ? 330 : 250} warna={WARNA_KOSONG} />
      <h2 className={tablet ? 'mt-4 text-[34px] font-extrabold' : 'mt-5 text-[27px] leading-[33px] font-extrabold text-balance'}>Semua gelas sudah diambil.</h2>
      <p className={cx('text-teks-kedua', tablet ? 'mb-3 text-[19px]' : 'mb-4 text-[17px] leading-6')}>Waktunya bilas blender.</p>
      <TautanTombol href="/kasir" varian="utama" className={tablet ? 'h-17 px-8 text-xl' : 'h-15 px-7 text-[19px]'}>
        Ke layar pesanan
      </TautanTombol>
    </div>
  )
}

/** Antrian racik (PRD 5.11, canvas Tuang-Antrian dan Tuang-HP-Antrian). */
export function LayarAntrianKasir() {
  const tablet = useTablet()
  const sekarang = useSekarang(30_000)
  const shift = useShiftTerbuka()
  const s = shift && shift !== 'memuat' ? shift : undefined
  const habis = useBahanHabis()
  const putus = useLayarTerputus(s?.id)
  const [tab, setTab] = useState<StatusAntrian>('menunggu')
  const [ganti, setGanti] = useState<Transaksi | null>(null)
  const [stiker, setStiker] = useState<Transaksi | null>(null)
  const data = useLiveQuery(
    () =>
      db()
        .transaksi.where('antrian')
        .anyOf(['menunggu', 'diracik', 'siap'])
        .filter((t) => t.status === 'lunas')
        .sortBy('dibayarPada'),
    [],
  )
  if (tablet === null || !data) return null
  const per = (id: StatusAntrian) => data.filter((t) => t.antrian === id)
  const pitaGanti = <PitaGantiMenu data={data} habis={habis} tablet={tablet} onGanti={setGanti} />
  const dialogGanti = (
    <>
      {ganti && <DialogGantiMenu key={ganti.id} t={ganti} habis={habis} tablet={tablet} onTutup={() => setGanti(null)} />}
      {stiker && <DialogCetakStiker t={stiker} tablet={tablet} onTutup={() => setStiker(null)} />}
    </>
  )
  const pitaPutus = putus && (
    <Pita aksi={<Tombol onClick={bukaLayarPembeli}>Buka lagi</Tombol>} className={tablet ? 'py-2 text-lg font-bold' : 'text-base font-bold'}>
      Layar antrian tidak tersambung. Panggil nomor secara lisan dulu.
    </Pita>
  )

  if (tablet)
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        {pitaGanti}
        {pitaPutus}
        {dialogGanti}
        {data.length === 0 ? (
          <Kosong tablet />
        ) : (
          <main className="grid min-h-0 flex-1 grid-cols-3">
            {KELOMPOK.map((k) => {
              const xs = per(k.id)
              return (
                <section key={k.id} aria-label={k.nama} className="flex min-h-0 min-w-0 flex-col border-r border-garis px-5 pt-4 last:border-r-0">
                  <h2 className="flex items-center justify-between text-[22px] leading-[30px] font-extrabold">
                    <span>{k.nama}</span>
                    <span className="font-semibold text-teks-kedua">{xs.length}</span>
                  </h2>
                  <div className="min-h-0 flex-1 overflow-y-auto">
                    {xs.map((t) => (
                      <KartuPesanan key={t.id} t={t} sekarang={sekarang} tanggalShift={s?.tanggal} habis={habis} onStiker={() => setStiker(t)} />
                    ))}
                    {!xs.length && <p className="py-8 text-center text-[17px] text-teks-kedua">{k.kosong}</p>}
                  </div>
                </section>
              )
            })}
          </main>
        )}
      </div>
    )

  const kini = per(tab)
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex shrink-0 items-center gap-2.5 px-3 py-2.5">
        <h1 className="flex-1 text-2xl font-extrabold">Antrian</h1>
        <TautanTombol href="/kasir">Pesanan</TautanTombol>
        <TombolMenuHP />
      </header>
      {pitaGanti}
      {pitaPutus && <div className="mb-2.5">{pitaPutus}</div>}
      {dialogGanti}
      {data.length > 0 && (
        <div role="group" aria-label="Status" className="flex shrink-0 gap-1.5 px-3">
          {KELOMPOK.map((k) => (
            <button
              key={k.id}
              type="button"
              aria-pressed={tab === k.id}
              onClick={() => setTab(k.id)}
              className={cx('h-13 flex-1 rounded-tombol border-[1.5px] p-0 text-base font-bold', tab === k.id ? 'border-tinta bg-tinta text-white' : 'border-tepi bg-white')}
            >
              {k.nama} {per(k.id).length}
            </button>
          ))}
        </div>
      )}
      <main className="flex min-h-0 flex-1 flex-col overflow-y-auto px-3">
        {data.length === 0 ? (
          <Kosong tablet={false} />
        ) : kini.length ? (
          kini.map((t) => <KartuPesanan key={t.id} t={t} sekarang={sekarang} tanggalShift={s?.tanggal} habis={habis} onStiker={() => setStiker(t)} />)
        ) : (
          <p className="py-8 text-center text-[17px] text-teks-kedua">{KELOMPOK.find((k) => k.id === tab)?.kosong}</p>
        )}
      </main>
    </div>
  )
}
