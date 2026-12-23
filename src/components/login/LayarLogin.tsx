'use client'
import { usaha } from '@/lib/katalog'
import { useRouter } from 'next/navigation'
import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useMemo, useState } from 'react'
import { teks } from '@/content/teks'
import { TigaGelas } from '@/components/GelasIlustrasi'
import { ShowcaseCTA } from '@/components/ShowcaseCTA'
import { Logo } from '@/components/Logo'
import { Keypad, type TombolKeypad } from '@/components/ui/Keypad'
import { Tombol, kelasTombol } from '@/components/ui/Tombol'
import { Toast } from '@/components/ui/Toast'
import { studioWaUrl } from '@/content/site'
import { mulaiKosong, sudahDibuka, shiftTerbuka } from '@/lib/aksi'
import { muatDemo } from '@/lib/demo'
import { bacaGagal, JEDA_MS, masukSesi, MAKS_SALAH, tulisGagal } from '@/lib/kunci'
import { cocokPin } from '@/lib/pin'
import { db } from '@/lib/db'
import { useSekarang, useTablet } from '@/lib/hooks'
import { formatJam, formatTanggalTanpaTahun, formatWaktuPanjang, tanggalJakarta } from '@/lib/waktu'
import { toastGagal } from '@/store/ui'
import { cx } from '@/lib/cx'

/** Login PIN (PRD 5.1, canvas Tuang-Login dan Tuang-HP-Login). */
export function LayarLogin() {
  const router = useRouter()
  const tablet = useTablet()
  const kini = useSekarang(1000)
  const dibuka = useLiveQuery(sudahDibuka, [], undefined)
  const [pin, setPin] = useState('')
  const [salah, setSalah] = useState(false)
  const [gagal, setGagal] = useState(() => (typeof window === 'undefined' ? { jumlah: 0, jedaSampai: 0 } : bacaGagal()))
  const [sibuk, setSibuk] = useState(false)

  const sisaJeda = Math.max(0, Math.ceil((gagal.jedaSampai - kini) / 1000))
  const terjeda = sisaJeda > 0
  const akunAktif = useLiveQuery(async () => (await db().akun.toArray()).filter((a) => a.aktif), [])
  // PIN per orang: PIN menentukan akun dan role-nya.
  const akun = useMemo(() => (pin.length === 4 ? akunAktif?.find((a) => cocokPin(pin, a)) : undefined), [pin, akunAktif])
  const benar = !!akun

  useEffect(() => {
    if (pin.length < 4 || benar || !akunAktif) return
    const t = setTimeout(() => {
      const jumlah = gagal.jumlah + 1
      const g = jumlah >= MAKS_SALAH ? { jumlah: 0, jedaSampai: Date.now() + JEDA_MS } : { jumlah, jedaSampai: 0 }
      tulisGagal(g)
      setGagal(g)
      setSalah(true)
      setPin('')
    }, 250)
    return () => clearTimeout(t)
  }, [pin, benar, gagal.jumlah, akunAktif])

  const tekan = (k: TombolKeypad) => {
    if (terjeda) return
    setSalah(false)
    setPin((v) => (k === 'Hapus' ? v.slice(0, -1) : v.length >= 4 ? v : v + k))
  }

  const masuk = async () => {
    if (!akun) return
    masukSesi(akun)
    tulisGagal({ jumlah: 0, jedaSampai: 0 })
    const s = await shiftTerbuka()
    // Owner tanpa shift masuk ke panel owner; kasir tanpa shift ke Buka shift.
    router.push(s ? '/kasir' : akun.role === 'owner' ? '/owner' : '/kasir/buka-shift')
  }

  const mulai = async (demo: boolean) => {
    setSibuk(true)
    try {
      if (demo) await muatDemo()
      else await mulaiKosong()
    } catch (e) {
      toastGagal(e)
    } finally {
      setSibuk(false)
    }
  }

  if (tablet === null) return null

  const keterangan = terjeda ? (
    <span role="status">PIN salah 3 kali. Coba lagi dalam {sisaJeda} detik.</span>
  ) : salah ? (
    <span role="status" className="font-bold text-batal">PIN salah. Coba lagi.</span>
  ) : (
    teks.pinDemo
  )

  const titik = (
    <div role="img" aria-label={`${pin.length} dari 4 digit PIN`} className={cx('flex justify-center', tablet ? 'gap-[18px]' : 'mt-3.5 mb-[18px] gap-4')}>
      {[0, 1, 2, 3].map((i) => (
        <span key={i} className={cx('rounded-full border-2 border-tinta', tablet ? 'size-[22px]' : 'size-5', i < pin.length && 'bg-tinta')} />
      ))}
    </div>
  )

  const tombolMulai = dibuka === false && (
    <div className={tablet ? 'mb-7 flex items-center gap-3' : 'grid grid-cols-2 gap-2'}>
      <Tombol ukuran="lg" disabled={sibuk} className={tablet ? '' : 'h-13 px-3.5 text-base'} onClick={() => mulai(true)}>
        {tablet ? 'Mulai dengan data contoh' : 'Pakai data contoh'}
      </Tombol>
      <Tombol ukuran="lg" disabled={sibuk} className={tablet ? '' : 'h-13 px-3.5 text-base'} onClick={() => mulai(false)}>
        Mulai kosong
      </Tombol>
    </div>
  )

  if (tablet)
    return (
      <div className="flex h-full">
        <div className="grid h-full min-h-[640px] w-full grid-cols-[minmax(0,1fr)_520px] 2xl:grid-cols-[minmax(0,1fr)_600px]">
          <main className="flex flex-col px-14 py-12">
            <div className="text-lg text-teks-kedua">{formatWaktuPanjang(kini)}</div>
            <h1 className="mt-2.5 text-[76px] leading-20 font-black">{usaha().nama}</h1>
            <p className="mt-1.5 text-2xl leading-8">{teks.tagline}</p>
            <TigaGelas className="mt-[34px] 2xl:h-auto 2xl:w-[640px]" />
            <div className="flex-1" />
            {tombolMulai}
            <ShowcaseCTA varian="login" />
          </main>
          <section aria-label="Masuk dengan PIN" className="flex flex-col justify-center gap-6 bg-permukaan px-20 py-16">
            <h2 className="text-center text-[28px] font-extrabold">Masukkan PIN</h2>
            {titik}
            <Keypad latar="abu" tinggi="h-19" onTekan={tekan} className={cx(terjeda && 'pointer-events-none opacity-40')} />
            {benar ? (
              <Tombol varian="utama" className="h-17 text-[22px]" onClick={masuk} data-autofocus>
                Masuk sebagai {akun?.nama}
              </Tombol>
            ) : (
              <div className="h-17 text-center text-lg leading-6">{keterangan}</div>
            )}
            <p className="text-center text-[15px] leading-5 text-teks-kedua">{teks.pinBukanPengaman}</p>
          </section>
        </div>
        <Toast />
      </div>
    )

  return (
    <main className="flex min-h-full flex-col px-5 pt-5 pb-4">
      <div className="flex items-end justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[15px] leading-5 text-teks-kedua">
            {formatTanggalTanpaTahun(tanggalJakarta(kini))}, {formatJam(kini)}
          </div>
          {/* Nama dua baris supaya muat di samping gelas, sampai lebar 320 px. */}
          <h1 className="mt-1 text-[clamp(38px,12vw,48px)] leading-[0.95] font-black">
            {usaha().nama.split(' ').map((k, i) => (
              <span key={i} className="block">
                {k}
              </span>
            ))}
          </h1>
        </div>
        <div className="w-[min(150px,38vw)] shrink-0">
          <TigaGelas lebar={150} className="h-auto w-full" />
        </div>
      </div>
      <h2 className="mt-5 text-center text-[22px] leading-7 font-extrabold">Masukkan PIN</h2>
      {titik}
      <Keypad tinggi="h-[66px]" onTekan={tekan} className={cx('gap-2 [&>button]:text-[26px]', terjeda && 'pointer-events-none opacity-40')} />
      <div className="mt-3 h-15">
        {benar ? (
          <Tombol varian="utama" className="h-15 w-full text-xl font-extrabold" onClick={masuk}>
            Masuk sebagai {akun?.nama}
          </Tombol>
        ) : (
          <div className="text-center text-[17px] leading-6">
            {keterangan}
            <br />
            <span className="text-[15px] text-teks-kedua">{teks.pinBukanPengaman}</span>
          </div>
        )}
      </div>
      <div className="min-h-6 flex-1" />
      {tombolMulai}
      <div className="mt-4 flex items-center gap-3 border-t border-garis pt-3.5">
        <div className="min-w-0 flex-1">
          <Logo className="h-6 w-[110px]" />
          <p className="mt-1 text-[15px] leading-[19px] text-teks-kedua">Mau aplikasi kasir seperti ini?</p>
        </div>
        <a href={studioWaUrl} target="_blank" rel="noopener noreferrer" className={kelasTombol('garis', 'md', 'px-3.5 text-tinta')}>
          Tanya via WhatsApp
        </a>
      </div>
      <Toast />
    </main>
  )
}
