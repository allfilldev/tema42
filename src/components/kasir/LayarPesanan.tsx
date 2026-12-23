'use client'
import { useState } from 'react'
import { menuBySlug, namaBahan, type KategoriId } from '@/content/menu'
import { teks } from '@/content/teks'
import { useNomorBerikutnya, useShiftTerbuka, useTablet } from '@/lib/hooks'
import { nomor as fmtNomor, rp } from '@/lib/format'
import { cx } from '@/lib/cx'
import { Ikon } from '@/components/Ikon'
import { GelasIlustrasi } from '@/components/GelasIlustrasi'
import { Sheet } from '@/components/ui/Sheet'
import { Tombol } from '@/components/ui/Tombol'
import { TombolMenuHP } from './NavHP'
import { GridMenu, GridMenuHP, KategoriHP } from './GridMenu'
import { PilihanKustom } from './PilihanKustom'
import { PilihBuah, RingkasRacik, ringkasRacik } from './RacikSendiri'
import { KanalDanStamp, PanelPesanan, TombolBayar } from './PanelPesanan'
import { BarisGelas } from './BarisGelas'
import { FotoGelas, IlustrasiAktif } from './GambarGelas'
import { usePesanan } from './usePesanan'
import { useKeranjang } from '@/store/keranjang'
import { KartuStamp } from './KartuStamp'
import type { BahanId } from '@/lib/tipe'

type Mode = 'menu' | 'racik'

function useNomor() {
  const shift = useShiftTerbuka()
  return useNomorBerikutnya(shift && shift !== 'memuat' ? shift.tanggal : undefined)
}

/** Panel kustom tablet, selalu terbuka di bawah grid, tinggi 228 (PRD 5.3). */
function PanelKustom({ p }: { p: ReturnType<typeof usePesanan> }) {
  const a = p.aktif
  if (!a)
    return (
      <div className="flex h-[190px] flex-col items-center justify-center gap-1">
        <div className="text-2xl font-extrabold">{teks.tagline}</div>
        <div className="text-[17px] text-teks-kedua">{teks.keranjangKosong}</div>
      </div>
    )
  const tambahan = menuBySlug.get(a.g.menu)?.kategori === 'tambahan'
  return (
    <div className="grid grid-cols-[68px_minmax(0,1fr)] gap-2 xl:grid-cols-[76px_minmax(0,1fr)]">
      <div className="-ml-2 flex h-[190px] flex-col items-center justify-end pb-[22px]">
        <IlustrasiAktif g={a.g} tambahan={tambahan} lebar={72} />
      </div>
      <div className="flex min-w-0 flex-col gap-3">
        <div className="flex h-12 items-center gap-2.5">
          <div className="min-w-0 flex-1">
            <div className="truncate text-[22px] leading-[26px] font-extrabold">{a.judul}</div>
            <div className="text-[15px] leading-[19px] text-teks-kedua">Gelas {a.i + 1}</div>
          </div>
          <div className="pr-2 text-xl font-bold">{rp(a.harga)}</div>
          <Tombol ikon={<Ikon nama="ganda" />} onClick={() => p.aksi.ganda()}>
            Gandakan
          </Tombol>
          <Tombol varian="batal" ikon={<Ikon nama="hapus" />} onClick={p.hapus}>
            Hapus
          </Tombol>
        </div>
        {a.habis ? (
          <div role="status" className="pt-3.5 text-[19px] font-bold text-batal">
            {namaBahan[a.habis]} habis. Pilih menu pengganti di atas, kustomnya tetap.
          </div>
        ) : tambahan ? (
          <div className="pt-3 text-[17px] text-teks-kedua">{teks.tanpaPilihan}</div>
        ) : (
          <PilihanKustom g={a.g} habis={p.habis} tata="tablet" />
        )}
      </div>
    </div>
  )
}

function PesananTablet() {
  const p = usePesanan()
  const nomor = useNomor()
  const [mode, setMode] = useState<Mode>('menu')
  const [buah, setBuah] = useState<BahanId[]>([])
  const [stamp, setStamp] = useState(false)

  const tambah = (slug: string, b?: BahanId[]) => {
    p.aksi.tambah(slug, p.habis, b)
    setMode('menu')
    setBuah([])
  }

  return (
    <div className="flex min-h-0 flex-1">
      {stamp && <KartuStamp tablet onTutup={() => setStamp(false)} />}
      <main className="flex min-w-0 flex-1 flex-col">
        <div className="min-h-0 flex-1 overflow-y-auto">
          {mode === 'menu' ? (
            <GridMenu kanal={p.kanal} habis={p.habis} gelas={p.gelas} aktif={p.aktif && !p.aktif.habis ? p.aktif.g : undefined} onTambah={(s) => tambah(s)} onRacik={() => setMode('racik')} />
          ) : (
            <div className="flex flex-col gap-4 px-5 pt-5">
              <div className="flex items-center justify-between">
                <h1 className="text-[28px] leading-[34px] font-extrabold">Racik sendiri</h1>
                <Tombol onClick={() => setMode('menu')}>Kembali ke menu</Tombol>
              </div>
              <PilihBuah pilih={buah} habis={p.habis} onUbah={setBuah} />
            </div>
          )}
        </div>
        <section aria-label="Kustom gelas" className="mx-5 mt-3 h-[228px] shrink-0 border-t border-garis pt-3.5">
          {mode === 'menu' ? <PanelKustom p={p} /> : <RingkasRacik pilih={buah} kanal={p.kanal} onTambah={() => tambah('racik', buah)} />}
        </section>
      </main>
      <PanelPesanan
        nomor={nomor}
        sorot={mode === 'menu'}
        onStamp={() => setStamp(true)}
        onPilihGelas={(i) => {
          p.aksi.pilih(i)
          setMode('menu')
        }}
      />
    </div>
  )
}

type SheetHP = 'kustom' | 'keranjang' | 'stamp' | null

function PesananHP() {
  const p = usePesanan()
  const nomor = useNomor()
  const [mode, setMode] = useState<Mode>('menu')
  const [buah, setBuah] = useState<BahanId[]>([])
  const [kategori, setKategori] = useState<KategoriId>('jus')
  const [sheet, setSheet] = useState<SheetHP>(null)
  const a = p.aktif

  const tambah = (slug: string, b?: BahanId[]) => {
    p.aksi.tambah(slug, p.habis, b)
    setMode('menu')
    setBuah([])
  }

  const pilihGelas = (i: number) => {
    p.aksi.pilih(i)
    const x = p.info[i]
    if (x?.habis) {
      // Gelas habis: tutup sheet dan buka kategori asalnya (PRD 5.7).
      setSheet(null)
      setMode('menu')
      const kat = menuBySlug.get(x.g.menu)?.kategori
      if (kat) setKategori(kat)
      else setMode('racik')
    } else setSheet('kustom')
  }

  const r = ringkasRacik(buah, p.kanal)
  const tambahan = a ? menuBySlug.get(a.g.menu)?.kategori === 'tambahan' : false

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex shrink-0 items-center gap-2.5 px-3 py-2.5">
        <div className="text-4xl leading-10 font-extrabold">{nomor ? fmtNomor(nomor) : '...'}</div>
        <input
          aria-label="Nama pembeli"
          placeholder="Nama pembeli"
          maxLength={24}
          value={p.nama}
          onChange={(e) => p.aksi.setNama(e.target.value)}
          className="h-12 w-0 min-w-0 flex-1 rounded-tombol border-[1.5px] border-tepi bg-white px-3.5 text-lg font-semibold"
        />
        <TombolMenuHP />
      </header>
      {mode === 'menu' && <KategoriHP nilai={kategori} onPilih={setKategori} />}
      <main className="tanpa-scrollbar min-h-0 flex-1 overflow-y-auto px-3 py-2">
        {mode === 'menu' ? (
          <GridMenuHP kategori={kategori} kanal={p.kanal} habis={p.habis} gelas={p.gelas} aktif={a && !a.habis ? a.g : undefined} onTambah={(s) => tambah(s)} onRacik={() => setMode('racik')} />
        ) : (
          <PilihBuah hp pilih={buah} habis={p.habis} onUbah={setBuah} />
        )}
      </main>
      <div className="flex shrink-0 flex-col gap-2.5 border-t border-garis bg-white px-3 pt-2.5 pb-[calc(14px+env(safe-area-inset-bottom))]">
        {mode === 'racik' ? (
          <>
            <div className="flex items-center gap-3">
              <GelasIlustrasi warna={r.warna} lebar={44} />
              <div className="min-w-0 flex-1">
                <div className="text-lg leading-[22px] font-extrabold">{r.judul}</div>
                <div className="text-[15px] leading-5 whitespace-pre-wrap text-teks-kedua">{r.hitung}</div>
              </div>
              <div aria-live="polite" className="text-[22px] font-extrabold">
                {rp(r.harga)}
              </div>
            </div>
            <div className="flex gap-2">
              <Tombol className="h-16 text-[17px]" onClick={() => setMode('menu')}>
                Kembali
              </Tombol>
              <Tombol varian="utama" disabled={r.belum} className="h-16 flex-1 px-2 text-lg" onClick={() => tambah('racik', buah)}>
                {r.teks}
              </Tombol>
            </div>
          </>
        ) : (
          <>
            {a ? (
              <div className="flex items-center gap-2.5">
                <FotoGelas g={a.g} ukuran={42} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[17px] leading-5 font-bold">{a.judul}</div>
                  <div className={cx('truncate text-[15px] leading-[19px] font-bold', a.habis ? 'text-batal' : 'text-es-gelap')}>
                    {a.habis ? `${namaBahan[a.habis]} habis, pilih menu lain` : a.kustom || (tambahan ? '' : teks.seperti)}
                  </div>
                </div>
                <Tombol onClick={() => setSheet('kustom')}>Ubah</Tombol>
              </div>
            ) : (
              <div className="py-2.5 text-center text-lg font-bold">Blender siap. {teks.keranjangKosong}</div>
            )}
            <div className="flex gap-2.5">
              <button type="button" onClick={() => setSheet('keranjang')} disabled={!p.gelas.length} className="min-h-16 flex-[1_0_auto] bg-transparent p-0 text-left">
                <span className="block text-base font-bold text-es-gelap">{p.gelas.length} gelas, lihat</span>
                <span aria-live="polite" className="block text-[30px] leading-[34px] font-extrabold">
                  {rp(p.total)}
                </span>
              </button>
              <TombolBayar p={p} className="h-16 text-[22px]" />
            </div>
          </>
        )}
      </div>

      {sheet === 'kustom' && a && (
        <Sheet label="Kustom gelas" onTutup={() => setSheet(null)}>
          <div className="flex items-center gap-3">
            <IlustrasiAktif g={a.g} tambahan={tambahan} lebar={52} />
            <div className="min-w-0 flex-1">
              <div className="text-[22px] leading-[26px] font-extrabold">{a.judul}</div>
              <div className="text-base text-teks-kedua">Gelas {a.i + 1}</div>
            </div>
            <div className="text-xl font-bold">{rp(a.harga)}</div>
          </div>
          {a.habis ? (
            <div role="status" className="text-lg font-bold text-batal">
              {namaBahan[a.habis]} habis. Pilih menu pengganti, kustomnya tetap.
            </div>
          ) : tambahan ? (
            <div className="text-[17px] text-teks-kedua">{teks.tanpaPilihan}</div>
          ) : (
            <PilihanKustom g={a.g} habis={p.habis} tata="hp" />
          )}
          <div className="sticky -bottom-4 -mx-4 -mb-4 flex shrink-0 gap-2 bg-white px-4 pt-2.5 pb-4">
            <Tombol
              varian="batal"
              aria-label="Hapus gelas"
              className="h-15 w-15 px-0"
              onClick={() => {
                setSheet(null)
                p.hapus()
              }}
            >
              <Ikon nama="hapus" ukuran={22} />
            </Tombol>
            <Tombol aria-label="Gandakan gelas" className="h-15 w-15 px-0" onClick={() => p.aksi.ganda()}>
              <Ikon nama="ganda" ukuran={22} />
            </Tombol>
            <Tombol varian="utama" className="h-15 flex-1 text-xl" onClick={() => setSheet(null)}>
              Simpan
            </Tombol>
          </div>
        </Sheet>
      )}

      {sheet === 'stamp' && <KartuStamp tablet={false} onTutup={() => setSheet('keranjang')} />}

      {sheet === 'keranjang' && (
        <Sheet label="Keranjang" onTutup={() => setSheet(null)}>
          <div className="flex items-center justify-between">
            <div className="text-[22px] font-extrabold">Pesanan {nomor ? fmtNomor(nomor) : ''}</div>
            <button type="button" aria-label="Tutup" onClick={() => setSheet(null)} className="flex size-12 items-center justify-center bg-transparent">
              <Ikon nama="tutup" ukuran={22} />
            </button>
          </div>
          <KanalDanStamp p={p} onStamp={() => setSheet('stamp')} />
          <div className="flex flex-col gap-0.5">
            {p.info.map((x) => (
              <BarisGelas key={x.g.id} x={x} aktif={x.i === p.iAktif} onPilih={() => pilihGelas(x.i)} />
            ))}
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[17px] text-teks-kedua">{p.gelas.length} gelas</span>
            <span className="text-[32px] font-extrabold">{rp(p.total)}</span>
          </div>
          <div className="flex">
            <TombolBayar p={p} className="h-16 text-[26px]" />
          </div>
        </Sheet>
      )}
    </div>
  )
}

/** Pesanan (PRD 5.3, 5.4). Tablet: grid + panel kustom + panel kanan. HP: kategori geser dan sheet. */
export function LayarPesanan() {
  const tablet = useTablet()
  const siap = useKeranjang((s) => s.siap)
  if (tablet === null || !siap) return null
  return tablet ? <PesananTablet /> : <PesananHP />
}
