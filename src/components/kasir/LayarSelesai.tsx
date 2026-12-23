'use client'
import { useRouter, useSearchParams } from 'next/navigation'
import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useRef, useState } from 'react'
import { db } from '@/lib/db'
import { gelasStiker } from '@/lib/laporan'
import { labelPesanan, namaMetode } from '@/lib/label'
import { judulGelas, ringkasKustom } from '@/lib/gelas'
import { nomor as fmtNomor, rp } from '@/lib/format'
import { usePengaturan, useTablet } from '@/lib/hooks'
import { cetakStiker, cetakStruk } from '@/lib/cetak'
import { Ikon } from '@/components/Ikon'
import { Tombol, TautanTombol } from '@/components/ui/Tombol'
import { PratinjauStiker } from '@/components/cetak/PratinjauStiker'
import { Struk } from '@/components/cetak/Cetakan'
import { Sheet } from '@/components/ui/Sheet'
import type { Transaksi } from '@/lib/tipe'

const MEMUAT = 'memuat' as const

/** Selesai (PRD 5.10): nomor besar, nama, kembalian, pratinjau stiker, cetak. */
export function LayarSelesai() {
  const router = useRouter()
  const tablet = useTablet()
  const cari = useSearchParams()
  const id = cari.get('trx') ?? ''
  const lihatStruk = cari.get('lihat') === 'struk'
  const [sheetStruk, setSheetStruk] = useState(false)
  const t = useLiveQuery(async () => (id ? ((await db().transaksi.get(id)) ?? null) : null), [id], MEMUAT as never) as Transaksi | null | typeof MEMUAT
  const pengaturan = usePengaturan()
  const dicetak = useRef(false)

  useEffect(() => {
    if (t === null) router.replace('/kasir')
  }, [t, router])

  // Cetak stiker setelah bayar menyala: dialog cetak langsung terbuka, sekali per transaksi.
  useEffect(() => {
    if (!t || t === MEMUAT || dicetak.current || !pengaturan.cetakStiker) return
    const kunci = `braga-dicetak-${t.id}`
    if (sessionStorage.getItem(kunci)) return
    dicetak.current = true
    sessionStorage.setItem(kunci, '1')
    if (gelasStiker(t).length) cetakStiker(t).then(() => (pengaturan.cetakStruk ? cetakStruk(t) : undefined))
    else if (pengaturan.cetakStruk) cetakStruk(t)
  }, [t, pengaturan.cetakStiker, pengaturan.cetakStruk])

  if (tablet === null || !t || t === MEMUAT) return null
  const stiker = gelasStiker(t)
  const label = labelPesanan(t)
  const status = `Lunas, ${namaMetode(t.bayar.metode).toLowerCase()}`
  const tunai = t.bayar.metode === 'tunai' || t.bayar.metode === 'campur'
  const judulStiker = stiker.length ? `${stiker.length} stiker gelas` : 'Tidak ada stiker gelas'
  const tombolCetak = stiker.length > 0 && (
    <Tombol varian="utama" ikon={<Ikon nama="cetak" ukuran={tablet ? 26 : 24} />} onClick={() => cetakStiker(t)} className={tablet ? 'h-20 flex-1 text-[26px] font-extrabold' : 'h-16 text-[21px] font-extrabold'}>
      Cetak {stiker.length} stiker
    </Tombol>
  )

  if (tablet)
    return (
      <div className="flex min-h-0 flex-1">
        <aside className="flex w-[440px] shrink-0 flex-col bg-tinta p-9 text-white">
          <div className="flex items-center gap-2.5 text-xl font-bold text-es">
            <Ikon nama="centang" ukuran={26} />
            {status}
          </div>
          <div aria-live="polite" className="mt-5 text-[168px] leading-[170px] font-black">
            {fmtNomor(t.nomor)}
          </div>
          <div className="truncate text-4xl leading-[42px] font-extrabold">{label}</div>
          <div className="flex-1" />
          {tunai && (
            <>
              <div className="text-[22px] text-teks-di-gelap">Kembalian</div>
              <div className="animate-pudar text-[72px] leading-[78px] font-black text-es">{rp(t.bayar.kembalian)}</div>
            </>
          )}
        </aside>
        {lihatStruk ? (
          <main className="flex min-w-0 flex-1 flex-col gap-5 overflow-y-auto bg-permukaan px-9 py-8">
            <div className="flex items-center justify-between">
              <h1 className="text-[30px] font-extrabold">Struk</h1>
              <TautanTombol href={`/kasir/selesai?trx=${encodeURIComponent(t.id)}`} replace className="h-13 text-[17px]">
                Kembali ke stiker
              </TautanTombol>
            </div>
            <div className="flex flex-1 items-start gap-9">
              <PratinjauStruk t={t} />
              <div className="flex flex-1 flex-col gap-4 pt-2">
                {teksStruk}
                <Tombol varian="utama" ikon={<Ikon nama="cetak" ukuran={26} />} className="h-19 text-[22px] font-extrabold" onClick={() => cetakStruk(t)}>
                  Cetak struk
                </Tombol>
              </div>
            </div>
          </main>
        ) : (
        <main className="flex min-w-0 flex-1 flex-col gap-5 bg-permukaan px-9 py-8">
          <div className="flex items-center justify-between">
            <h1 className="text-[30px] font-extrabold">{judulStiker}</h1>
            <TautanTombol href={`/kasir/selesai?trx=${encodeURIComponent(t.id)}&lihat=struk`} replace className="h-13 text-[17px]">
              Cetak struk
            </TautanTombol>
          </div>
          <div className="tanpa-scrollbar grid min-h-0 grid-cols-[repeat(auto-fill,240px)] content-start gap-3.5 overflow-y-auto">
            {stiker.map((g, i) => (
              <PratinjauStiker key={g.id} nomor={t.nomor} label={label} g={g} ke={i + 1} dari={stiker.length} />
            ))}
          </div>
          <div className="flex-1" />
          {stiker.length > 0 && <p className="text-base leading-[22px] text-teks-kedua">Dialog cetak browser akan terbuka. Pilih printer label 40 × 30 mm.</p>}
          <div className="flex gap-3">
            <TautanTombol href="/kasir" className="h-20 w-[220px] text-xl">
              Pesanan baru
            </TautanTombol>
            {tombolCetak}
          </div>
        </main>
        )}
      </div>
    )

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="shrink-0 bg-tinta px-4 py-[18px] text-white">
        <div className="flex items-center gap-2 text-[17px] font-bold text-es">
          <Ikon nama="centang" ukuran={24} />
          {status}
        </div>
        <div className="mt-1.5 flex items-end justify-between gap-3">
          <div className="min-w-0">
            <div aria-live="polite" className="text-8xl leading-[92px] font-black">
              {fmtNomor(t.nomor)}
            </div>
            <div className="truncate text-[22px] leading-7 font-extrabold">{label}</div>
          </div>
          {tunai && (
            <div className="text-right">
              <div className="text-[17px] text-teks-di-gelap">Kembalian</div>
              <div className="text-[38px] leading-11 font-black text-es">{rp(t.bayar.kembalian)}</div>
            </div>
          )}
        </div>
      </div>
      <main className="min-h-0 flex-1 overflow-y-auto px-4 pt-3.5">
        <h1 className="mb-1 text-xl leading-[26px] font-extrabold">{judulStiker}</h1>
        {stiker.map((g, i) => (
          <div key={g.id} className="flex min-h-14 items-center justify-between gap-3 border-b border-garis">
            <span className="text-[17px] leading-[21px] font-bold">
              {judulGelas(g)}
              {ringkasKustom(g) && <span className="block text-[15px] leading-[19px] font-extrabold text-es-gelap uppercase">{ringkasKustom(g)}</span>}
            </span>
            <span className="text-[15px] whitespace-nowrap text-teks-kedua">
              {i + 1} dari {stiker.length}
            </span>
          </div>
        ))}
        {stiker.length > 0 && <p className="py-3 text-[15px] leading-5 text-teks-kedua">Dialog cetak browser akan terbuka. Pilih printer label 40 × 30 mm.</p>}
      </main>
      <div className="flex shrink-0 flex-col gap-2 px-4 pt-2.5 pb-[calc(16px+env(safe-area-inset-bottom))]">
        {tombolCetak}
        <div className="flex gap-2">
          <Tombol className="h-13 flex-1 px-0 text-[17px]" onClick={() => setSheetStruk(true)}>
            Cetak struk
          </Tombol>
          <TautanTombol href="/kasir" className="h-13 flex-1 px-0 text-[17px]">
            Pesanan baru
          </TautanTombol>
        </div>
      </div>
      {(sheetStruk || lihatStruk) && (
        <Sheet label="Struk" onTutup={() => (lihatStruk ? router.replace(`/kasir/selesai?trx=${encodeURIComponent(t.id)}`) : setSheetStruk(false))} tinggi="max-h-[92%]">
          <h2 className="shrink-0 text-2xl font-extrabold">Struk</h2>
          <div className="flex justify-center">
            <PratinjauStruk t={t} />
          </div>
          {teksStruk}
          <div className="sticky -bottom-4 -mx-4 -mb-4 shrink-0 bg-white px-4 pt-2.5 pb-4">
            <Tombol varian="utama" ikon={<Ikon nama="cetak" ukuran={24} />} className="h-15 w-full text-xl font-extrabold" onClick={() => cetakStruk(t)}>
              Cetak struk
            </Tombol>
          </div>
        </Sheet>
      )}
    </div>
  )
}

const teksStruk = (
  <>
    <p className="text-lg leading-[26px] font-bold lg:text-[22px] lg:leading-[29px]">Struk hanya dicetak kalau pembeli minta.</p>
    <p className="text-base leading-[22px] text-teks-kedua lg:text-lg lg:leading-[26px]">Pilih printer struk 58 mm di dialog cetak. Struk juga bisa dicetak nanti dari Riwayat.</p>
  </>
)

/** Pratinjau struk di layar: isi yang sama dengan cetakan, diperbesar sedikit. */
function PratinjauStruk({ t }: { t: Transaksi }) {
  return (
    <div className="shrink-0 overflow-hidden rounded-[4px] border border-tepi-stiker bg-white" style={{ zoom: 1.2 }}>
      <Struk t={t} />
    </div>
  )
}
