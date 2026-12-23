'use client'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { usaha } from '@/content/usaha'
import { selesaikanPesanan } from '@/lib/aksi'
import { simpanTertahan } from '@/lib/penyimpanan'
import { bagianTunai, diterima, kembalian as hitungKembalian, kurang as hitungKurang, qrisCampurValid } from '@/lib/bayar'
import { angka, nomor as fmtNomor, rp } from '@/lib/format'
import { ketikNominal } from '@/lib/keypad'
import { useNomorBerikutnya, useShiftTerbuka, useTablet } from '@/lib/hooks'
import { cx } from '@/lib/cx'
import { useKeranjang } from '@/store/keranjang'
import { toastGagal, useUi } from '@/store/ui'
import { Ikon } from '@/components/Ikon'
import { Keypad } from '@/components/ui/Keypad'
import { Tombol, TautanTombol } from '@/components/ui/Tombol'
import { DialogNominal } from './DialogNominal'
import { usePesanan } from './usePesanan'
import type { MetodeBayar } from '@/lib/tipe'

const ON = 'border-tinta bg-tinta text-white'
const OFF = 'border-tepi bg-white text-tinta'
const NAMA: Record<MetodeBayar, string> = { tunai: 'Tunai', qris: 'QRIS', campur: 'Campur', aplikasi: 'Lewat aplikasi' }

/** State dan hitungan layar Bayar (PRD 5.9, 6.2). */
function useBayar() {
  const p = usePesanan()
  const router = useRouter()
  const shift = useShiftTerbuka()
  const nomor = useNomorBerikutnya(shift && shift !== 'memuat' ? shift.tanggal : undefined)
  const pilihanMetode: MetodeBayar[] = p.ojol ? ['aplikasi', 'tunai'] : ['tunai', 'qris', 'campur']
  const [metode, setMetodeMentah] = useState<MetodeBayar>(pilihanMetode[0])
  const [uang, setUang] = useState<number[]>([])
  const [lain, setLain] = useState(0)
  const [qris, setQris] = useState(0)
  const [qOk, setQOk] = useState(false)
  const [qTampil, setQTampil] = useState(false)
  const [sibuk, setSibuk] = useState(false)
  const kirim = useRef(false)

  const T = p.total
  const nol = T === 0
  const met: MetodeBayar = nol ? 'tunai' : metode
  const tunai = bagianTunai(met, T, qris)
  const faseQris = met === 'campur' && !qOk
  const tahapTunai = met === 'tunai' || (met === 'campur' && qOk)
  const dt = diterima(uang)
  const cukup = met === 'aplikasi' || (tahapTunai && dt >= tunai)

  const setMetode = (m: MetodeBayar) => {
    setMetodeMentah(m)
    setUang([])
    setLain(0)
    setQris(0)
    setQOk(false)
    setQTampil(false)
  }

  const selesai = async (metodeAkhir: MetodeBayar = met) => {
    if (kirim.current) return
    kirim.current = true
    setSibuk(true)
    const s = useKeranjang.getState()
    const id = s.mulaiBayar()
    try {
      // Penyimpanan penuh: data ditahan lalu disimpan ulang otomatis dengan id yang sama (PRD 5.16).
      await simpanTertahan(nomor ? `Transaksi ${fmtNomor(nomor)}` : 'Transaksi terakhir', () => selesaikanPesanan({
        id,
        gelas: s.gelas,
        nama: s.nama,
        kanal: s.kanal,
        nomorAplikasi: s.nomorAplikasi,
        stamp: s.stamp ? { hp: s.stamp.hp, nama: s.stamp.nama } : undefined,
        metode: metodeAkhir,
        qris: metodeAkhir === 'campur' ? qris : undefined,
        uang: metodeAkhir === 'tunai' || metodeAkhir === 'campur' ? uang : [],
      }))
      router.replace(`/kasir/selesai?trx=${encodeURIComponent(id)}`)
      s.kosongkan()
    } catch (e) {
      toastGagal(e)
      kirim.current = false
      setSibuk(false)
    }
  }

  const label = p.ojol && p.nama.trim() === '' ? `${p.kanal.nama}` : p.nama.trim() || ''
  const judul = `Bayar ${nomor ? fmtNomor(nomor) : ''}${label ? `, ${label}` : ''}`

  return {
    p, T, nol, met, metode, pilihanMetode, setMetode, uang, setUang, lain, setLain, qris, setQris, qOk, setQOk, qTampil, setQTampil,
    tunai, faseQris, tahapTunai, dt, cukup, sibuk, selesai, judul,
    kembali: hitungKembalian(uang, tunai), kurang: hitungKurang(uang, tunai),
    alasan: met === 'qris' ? 'Tunggu notifikasi QRIS' : faseQris ? 'Isi bagian QRIS dulu' : met === 'aplikasi' && !p.nomorAplikasi.trim() ? 'Isi nomor aplikasi' : 'Uang belum cukup',
  }
}
type B = ReturnType<typeof useBayar>

function SegmenMetode({ b, besar }: { b: B; besar: boolean }) {
  if (b.nol) return null
  return (
    <div role="group" aria-label="Cara bayar" className={cx('flex shrink-0', besar ? 'gap-2' : 'gap-1.5')}>
      {b.pilihanMetode.map((m) => (
        <button
          key={m}
          type="button"
          aria-pressed={b.metode === m}
          onClick={() => b.setMetode(m)}
          className={cx('flex-1 rounded-tombol border-[1.5px] p-0 font-bold', besar ? 'h-15 text-xl' : 'h-13 text-[17px]', b.metode === m ? ON : OFF)}
        >
          {NAMA[m]}
        </button>
      ))}
    </div>
  )
}

function KartuQris({ b, ukuran }: { b: B; ukuran: number }) {
  const n = b.met === 'qris' ? b.T : b.qris
  return (
    <Image src="/qris-contoh.svg" alt={`QRIS contoh ${rp(n)}, bukan kode pembayaran sungguhan`} width={ukuran} height={ukuran} unoptimized className="block" />
  )
}

/** Panel kanan gelap: harus dibayar, diterima, kembalian (canvas Tuang-Bayar-Tunai). */
function RingkasanGelap({ b }: { b: B }) {
  const aplikasi = b.met === 'aplikasi'
  return (
    <aside aria-label="Ringkasan bayar" className="flex w-[400px] shrink-0 flex-col bg-tinta p-7 text-white xl:w-[480px] xl:p-8">
      <div className="text-xl text-teks-di-gelap">{aplikasi ? 'Dibayar lewat aplikasi' : b.met === 'campur' && b.qOk ? 'Sisa tunai' : 'Harus dibayar'}</div>
      <div aria-live="polite" className="text-[52px] leading-[60px] font-extrabold xl:text-[60px] xl:leading-[66px]">
        {rp(b.met === 'campur' && b.qOk ? b.tunai : b.T)}
      </div>
      {aplikasi ? (
        <>
          <div className="mt-6 flex flex-col gap-3 overflow-y-auto">
            {b.p.info.map((x) => (
              <div key={x.g.id} className="flex items-center justify-between gap-4 text-xl">
                <span className="min-w-0 truncate">{x.judul}</span>
                <span>{angka(x.dibayar)}</span>
              </div>
            ))}
          </div>
          <div className="flex-1" />
        </>
      ) : b.tahapTunai || b.nol ? (
        <>
          <div className="mt-[26px] text-xl text-teks-di-gelap">Diterima</div>
          <div className="text-[40px] leading-[46px] font-bold">{rp(b.dt)}</div>
          <div className="min-h-6 text-lg leading-6 text-teks-di-gelap">{b.uang.map(angka).join(' + ')}</div>
          <div className="flex-1" />
          <div className="text-2xl font-semibold">{b.dt && b.kurang ? 'Kurang' : 'Kembalian'}</div>
          <div aria-live="polite" className={cx('mb-[26px] animate-pudar text-[68px] leading-[76px] font-black xl:text-[88px] xl:leading-24', b.dt && !b.kurang ? 'text-es' : 'text-redup-di-gelap')}>
            {rp(b.dt ? (b.kurang || b.kembali) : 0)}
          </div>
        </>
      ) : (
        <div className="flex-1" />
      )}
      {b.cukup ? (
        <Tombol varian="utama" disabled={b.sibuk || (b.met === 'aplikasi' && !b.p.nomorAplikasi.trim())} onClick={() => b.selesai()} className="h-20 text-[26px] font-extrabold">
          {b.met === 'aplikasi' ? 'Simpan ke antrian' : 'Selesai'}
        </Tombol>
      ) : (
        <button type="button" disabled className="flex h-20 items-center justify-center rounded-tombol bg-tinta-2 text-xl font-bold text-teks-di-gelap">
          {b.alasan}
        </button>
      )}
    </aside>
  )
}

function TombolUang({ b, besar, onLain }: { b: B; besar: boolean; onLain?: () => void }) {
  const k = cx('rounded-tombol border-[1.5px] border-tepi bg-white font-bold active:bg-permukaan', besar ? 'h-21 text-xl xl:text-2xl' : 'h-16 text-xl')
  return (
    <>
      <button type="button" onClick={() => b.setUang(b.tunai > 0 ? [b.tunai] : [])} className={cx(k, besar ? 'text-lg xl:text-xl' : 'text-lg')}>
        Uang pas
      </button>
      {onLain && (
        <button type="button" onClick={onLain} className={cx(k, 'text-lg')}>
          Nominal lain
        </button>
      )}
      {usaha.uangCepat.map((n) => (
        <button key={n} type="button" onClick={() => b.setUang((u) => [...u, n])} className={k}>
          {angka(n)}
        </button>
      ))}
    </>
  )
}

function IsiQris({ b, besar }: { b: B; besar: boolean }) {
  const n = b.met === 'qris' ? b.T : b.qris
  const sudah = () => (b.met === 'qris' ? b.selesai('qris') : (b.setQOk(true), b.setQTampil(false)))
  const belum = () => (b.met === 'qris' ? b.setMetode('tunai') : b.setQTampil(false))
  if (!besar)
    return (
      <>
        <div className="flex items-center justify-center">
          <KartuQris b={b} ukuran={190} />
        </div>
        <div className="text-center text-[28px] font-extrabold">{rp(n)}</div>
        <p className="text-base leading-[22px]">Lihat notifikasi masuk di HP usaha. Aplikasi ini tidak bisa mengecek QRIS.</p>
        <Tombol varian="utama" disabled={b.sibuk} className="h-15 shrink-0 text-[19px]" onClick={sudah}>
          Sudah masuk {rp(n)}
        </Tombol>
        <Tombol className="h-13 shrink-0" onClick={belum}>
          Belum masuk, kembali
        </Tombol>
      </>
    )
  return (
    <div className="grid flex-1 grid-cols-[300px_minmax(0,1fr)] items-center gap-8">
      <div className="rounded-ubin border-[1.5px] border-garis p-[22px]">
        <KartuQris b={b} ukuran={252} />
      </div>
      <div className="flex flex-col gap-4">
        <div className="text-[52px] leading-14 font-extrabold">{rp(n)}</div>
        <p className="text-[19px] leading-[27px]">Minta pembeli scan, lalu lihat notifikasi masuk di HP usaha. Aplikasi ini tidak bisa mengecek pembayaran QRIS.</p>
        <Tombol varian="utama" disabled={b.sibuk} className="h-19 text-[22px] font-extrabold" onClick={sudah}>
          Sudah masuk {rp(n)}
        </Tombol>
        <Tombol ukuran="lg" className="text-lg" onClick={belum}>
          Belum masuk, kembali
        </Tombol>
      </div>
    </div>
  )
}

function IsiBagianQris({ b, besar }: { b: B; besar: boolean }) {
  const valid = qrisCampurValid(b.qris, b.T)
  return (
    <div className={cx('flex flex-col', besar ? 'gap-5' : 'gap-3')}>
      <div className="flex items-end justify-between">
        <div>
          <div className={besar ? 'text-lg text-teks-kedua' : 'text-[17px]'}>Bagian QRIS</div>
          <div aria-live="polite" className={besar ? 'text-[56px] leading-[62px] font-extrabold' : 'text-4xl font-extrabold'}>
            {rp(b.qris)}
          </div>
        </div>
        <div className={cx('font-bold', besar ? 'pb-2 text-[22px]' : 'text-lg')}>Sisa tunai {rp(b.T - b.qris)}</div>
      </div>
      <div className={besar ? 'w-full max-w-[520px]' : ''}>
        <Keypad kiriBawah="000" tinggi={besar ? 'h-19' : 'h-14'} className="gap-2 [&>button]:text-2xl" onTekan={(k) => b.setQris(Math.min(b.T - 1, ketikNominal(b.qris, k)))} />
      </div>
      <Tombol disabled={!valid} className={cx(besar ? 'h-16 max-w-[520px] text-xl' : 'h-14 shrink-0 text-lg')} onClick={() => b.setQTampil(true)}>
        Tampilkan QRIS
      </Tombol>
    </div>
  )
}

function IsiAplikasi({ b, besar }: { b: B; besar: boolean }) {
  return (
    <div className="flex flex-col gap-3">
      <label htmlFor="nomor-aplikasi" className={besar ? 'text-xl text-teks-kedua' : 'text-[17px] text-teks-kedua'}>
        Nomor pesanan aplikasi
      </label>
      <input
        id="nomor-aplikasi"
        inputMode="numeric"
        value={b.p.nomorAplikasi}
        onChange={(e) => b.p.aksi.setNomorAplikasi(e.target.value)}
        className={cx('block w-full rounded-tombol border-[1.5px] border-tepi bg-white px-3.5 font-extrabold', besar ? 'h-24 text-[52px]' : 'h-16 text-4xl')}
      />
      <p className={cx('text-teks-kedua', besar ? 'text-[19px] leading-[27px]' : 'text-base leading-[22px]')}>Cocokkan nomornya dengan layar pengemudi. Uangnya tidak masuk laci.</p>
    </div>
  )
}

function BayarTablet({ b }: { b: B }) {
  return (
    <div className="flex min-h-0 flex-1">
      <main className="flex min-w-0 flex-1 flex-col gap-5 px-7 pt-5 pb-7">
        <div className="flex items-center gap-4">
          <TautanTombol href="/kasir" aria-label="Kembali ke pesanan" className="w-14 px-0" ukuran="lg">
            <Ikon nama="kembali" ukuran={26} />
          </TautanTombol>
          <h1 className="min-w-0 flex-1 truncate text-[30px] font-extrabold">{b.judul}</h1>
          <span className="text-lg text-teks-kedua">{b.p.gelas.length} gelas</span>
        </div>
        <SegmenMetode b={b} besar />
        {b.nol ? (
          <p className="text-xl">Satu gelas gratis dari stamp. Tidak ada yang perlu dibayar.</p>
        ) : b.met === 'aplikasi' ? (
          <IsiAplikasi b={b} besar />
        ) : b.met === 'qris' || (b.faseQris && b.qTampil) ? (
          <IsiQris b={b} besar />
        ) : b.faseQris ? (
          <IsiBagianQris b={b} besar />
        ) : (
          <>
            {b.met === 'campur' && (
              <div className="flex items-center gap-2.5 text-lg font-bold text-siap">
                <Ikon nama="centang" ukuran={22} />
                QRIS masuk {rp(b.qris)}
              </div>
            )}
            <div className="grid grid-cols-5 gap-2">
              <TombolUang b={b} besar />
            </div>
            <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_220px] gap-4">
              <Keypad kiriBawah="000" tinggi="h-[82px]" className="content-start gap-2 [&>button]:text-2xl" onTekan={(k) => b.setLain((v) => ketikNominal(v, k))} />
              <div className="flex flex-col gap-2">
                <div aria-live="polite" className="flex h-[82px] items-center justify-end rounded-tombol border-[1.5px] border-tepi px-4 text-2xl font-bold">
                  {b.lain ? angka(b.lain) : <span className="text-xl font-medium text-teks-kedua">Nominal lain</span>}
                </div>
                <Tombol
                  className="h-[82px] text-xl"
                  disabled={!b.lain}
                  onClick={() => {
                    const n = b.lain
                    b.setUang((u) => [...u, n])
                    b.setLain(0)
                  }}
                >
                  Tambahkan
                </Tombol>
                <Tombol
                  className="h-[82px] text-xl"
                  onClick={() => {
                    b.setUang([])
                    b.setLain(0)
                  }}
                >
                  Ulang
                </Tombol>
              </div>
            </div>
          </>
        )}
      </main>
      <RingkasanGelap b={b} />
    </div>
  )
}

function BayarHP({ b }: { b: B }) {
  const [nominal, setNominal] = useState(false)
  const aplikasi = b.met === 'aplikasi'
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 flex-col bg-tinta px-4 pt-3 pb-4 text-white">
        <div className="flex items-center gap-2">
          <TautanTombol href="/kasir" varian="teks" aria-label="Kembali" className="-ml-3 h-12 w-12 justify-center text-white">
            <Ikon nama="kembali" ukuran={26} />
          </TautanTombol>
          <h1 className="min-w-0 flex-1 truncate text-xl font-extrabold">{b.judul}</h1>
        </div>
        <div className="flex items-center justify-between gap-3 text-[19px] leading-[22px]">
          <span>{aplikasi ? 'Dibayar lewat aplikasi' : b.met === 'campur' && b.qOk ? 'Sisa tunai' : 'Harus dibayar'}</span>
          <span className="font-bold">{rp(b.met === 'campur' && b.qOk ? b.tunai : b.T)}</span>
        </div>
        {(b.tahapTunai || b.nol) && (
          <>
            <div className="mt-1.5 flex items-center justify-between gap-3 text-[19px] leading-[22px]">
              <span>Diterima</span>
              <span className="font-bold">{rp(b.dt)}</span>
            </div>
            <div className="min-h-5 text-right text-base leading-5 text-teks-di-gelap">{b.uang.map(angka).join(' + ')}</div>
            <div className="mt-1 text-lg">{b.dt && b.kurang ? 'Kurang' : 'Kembalian'}</div>
            <div aria-live="polite" className={cx('animate-pudar text-[64px] leading-[66px] font-black', b.dt && !b.kurang ? 'text-es' : 'text-redup-di-gelap')}>
              {rp(b.dt ? (b.kurang || b.kembali) : 0)}
            </div>
          </>
        )}
      </div>
      <main className="tanpa-scrollbar flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 py-3.5">
        <SegmenMetode b={b} besar={false} />
        {b.nol ? (
          <p className="text-lg">Satu gelas gratis dari stamp. Tidak ada yang perlu dibayar.</p>
        ) : aplikasi ? (
          <IsiAplikasi b={b} besar={false} />
        ) : b.met === 'qris' || (b.faseQris && b.qTampil) ? (
          <IsiQris b={b} besar={false} />
        ) : b.faseQris ? (
          <IsiBagianQris b={b} besar={false} />
        ) : (
          <>
            {b.met === 'campur' && (
              <div className="flex items-center gap-2 text-[17px] font-bold text-siap">
                <Ikon nama="centang" />
                QRIS masuk {rp(b.qris)}
              </div>
            )}
            <div className="grid grid-cols-2 gap-2">
              <TombolUang b={b} besar={false} onLain={() => setNominal(true)} />
              <button type="button" onClick={() => b.setUang([])} className="col-span-2 h-16 rounded-tombol border-[1.5px] border-tepi bg-white text-lg font-bold">
                Ulang
              </button>
            </div>
          </>
        )}
      </main>
      <div className="flex shrink-0 px-4 pt-2.5 pb-[calc(16px+env(safe-area-inset-bottom))]">
        {b.cukup ? (
          <Tombol varian="utama" disabled={b.sibuk || (aplikasi && !b.p.nomorAplikasi.trim())} onClick={() => b.selesai()} className="h-16 flex-1 text-[22px] font-extrabold">
            {aplikasi ? 'Simpan ke antrian' : 'Selesai'}
          </Tombol>
        ) : (
          <Tombol disabled className="h-16 flex-1 text-lg">
            {b.alasan}
          </Tombol>
        )}
      </div>
      {nominal && (
        <DialogNominal
          judul="Nominal lain"
          onTutup={() => setNominal(false)}
          onSimpan={(n) => {
            b.setUang((u) => [...u, n])
            setNominal(false)
          }}
        />
      )}
    </div>
  )
}

function IsiBayar({ tablet }: { tablet: boolean }) {
  const router = useRouter()
  const b = useBayar()
  const kosong = useKeranjang((s) => s.gelas.length === 0)

  useEffect(() => {
    // id transaksi dibuat saat layar Bayar dibuka (PRD 5.9)
    if (!kosong) useKeranjang.getState().mulaiBayar()
    else if (!b.sibuk) router.replace('/kasir')
  }, [kosong, router, b.sibuk])

  if (kosong) return null
  return tablet ? <BayarTablet b={b} /> : <BayarHP b={b} />
}

/** Bayar (PRD 5.9). Keranjang kosong kembali ke /kasir. Kunci otomatis dijeda di layar ini. */
export function LayarBayar() {
  const tablet = useTablet()
  const siap = useKeranjang((s) => s.siap)
  const tambahJeda = useUi((s) => s.tambahJedaKunci)

  useEffect(() => {
    tambahJeda(1)
    return () => tambahJeda(-1)
  }, [tambahJeda])

  if (tablet === null || !siap) return null
  // IsiBayar baru dipasang setelah draft siap, jadi metode bawaan (ojol = lewat aplikasi) sudah benar.
  return <IsiBayar tablet={tablet} />
}
