'use client'
import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useRef, useState } from 'react'
import { usaha } from '@/content/usaha'
import { warnaBahan } from '@/content/menu'
import { db } from '@/lib/db'
import { labelPesanan } from '@/lib/label'
import { nomor as fmtNomor } from '@/lib/format'
import { usePengaturan, useShiftTerbuka } from '@/lib/hooks'
import { BATAS_PUTUS, dengar, INTERVAL_HIDUP, kirim } from '@/lib/saluran'
import { bunyiPanggil, siapkanBunyi } from '@/lib/bunyi'
import { cx } from '@/lib/cx'
import type { Transaksi } from '@/lib/tipe'

const LEBAR = 1920
const TINGGI = 1080
const TAMPIL_MIN = 5_000
const MAKS_SIAP_LAIN = 4
const MAKS_RACIK = 6

interface Panggilan {
  nomor: number
  nama: string
  kunci: number
}

/** Skala desain 1920 × 1080 menurut sisi yang lebih sempit (PRD 5.12). */
function useSkala() {
  const [s, setS] = useState(1)
  useEffect(() => {
    const ukur = () => setS(Math.min(window.innerWidth / LEBAR, window.innerHeight / TINGGI))
    ukur()
    window.addEventListener('resize', ukur)
    return () => window.removeEventListener('resize', ukur)
  }, [])
  return s
}

/** wakeLock dijaga selama layar terlihat. */
function useWakeLock(aktif: boolean) {
  useEffect(() => {
    if (!aktif || !('wakeLock' in navigator)) return
    let kunci: WakeLockSentinel | null = null
    const minta = () => {
      if (document.visibilityState !== 'visible') return
      navigator.wakeLock
        .request('screen')
        .then((k) => (kunci = k))
        .catch(() => {})
    }
    minta()
    document.addEventListener('visibilitychange', minta)
    return () => {
      document.removeEventListener('visibilitychange', minta)
      kunci?.release().catch(() => {})
    }
  }, [aktif])
}

function Blender() {
  return (
    <svg aria-hidden="true" width="300" height="400" viewBox="0 0 120 160" className="block">
      <path d="M28 24H92L84 104H36Z" className="fill-gelas" />
      <path d="M31.5 52Q46 46 60 52T88.6 52L83.4 101H36.6Z" style={{ fill: warnaBahan.mangga }} />
      <path d="M44 74Q60 62 76 74Q60 86 44 74Z" className="fill-white" fillOpacity=".45" />
      <path d="M91 36H102Q108 36 107 44L103 74Q102 82 94 82H87" fill="none" className="stroke-gelas-tutup" strokeWidth="7" strokeLinecap="round" />
      <rect x="24" y="16" width="72" height="9" rx="4.5" className="fill-tinta" />
      <rect x="50" y="7" width="20" height="10" rx="4" className="fill-tinta" />
      <path d="M34 106H86L94 146Q94 152 88 152H32Q26 152 26 146Z" className="fill-tinta" />
      <circle cx="60" cy="130" r="9" className="fill-es" />
    </svg>
  )
}

/** Layar pembeli di monitor kedua (PRD 5.12, canvas Tuang-Layar-Antrian). Tanpa PIN, tanpa jalan ke kasir. */
export function LayarPembeli() {
  const skala = useSkala()
  const pengaturan = usePengaturan()
  const shift = useShiftTerbuka()
  const s = shift && shift !== 'memuat' ? shift : undefined
  const [mulai, setMulai] = useState(false)
  const [kasirHidup, setKasirHidup] = useState(() => Date.now())
  const [sekarang, setSekarang] = useState(() => Date.now())
  const [tampil, setTampil] = useState<Panggilan | null>(null)
  const [keluar, setKeluar] = useState(false)
  /** true selama panggilan dari saluran sedang ditahan tampil minimal 5 detik */
  const [ditahan, setDitahan] = useState(false)
  const antre = useRef<Panggilan[]>([])
  const terkunciSampai = useRef(0)
  const bunyiRef = useRef(false)
  useEffect(() => {
    bunyiRef.current = mulai && pengaturan.bunyi
  }, [mulai, pengaturan.bunyi])
  const lepasTahan = useRef<ReturnType<typeof setTimeout>>(undefined)

  // Pesanan Siap dan Diracik dari tanggal usaha shift terbuka. Nomor "kemarin" tidak ditampilkan.
  const data = useLiveQuery(
    async () => {
      if (!s) return [] as Transaksi[]
      return db()
        .transaksi.where('tanggal')
        .equals(s.tanggal)
        .filter((t) => t.status === 'lunas' && (t.antrian === 'siap' || t.antrian === 'diracik'))
        .toArray()
    },
    [s?.tanggal],
  )

  const nama = (x: string) => (pengaturan.tampilNama ? x : '')

  // Saluran: sinyal hidup tiap 2 detik selama terlihat, tutup saat pagehide, dengarkan panggil.
  useEffect(() => {
    /** Tampilkan panggilan berikutnya bila kunci 5 detik sudah lewat. Dua panggilan berdekatan diantre. */
    function lanjut() {
      const kini = Date.now()
      if (kini < terkunciSampai.current) {
        setTimeout(lanjut, terkunciSampai.current - kini + 10)
        return
      }
      const p = antre.current.shift()
      if (!p) return
      terkunciSampai.current = kini + TAMPIL_MIN
      setDitahan(true)
      clearTimeout(lepasTahan.current)
      lepasTahan.current = setTimeout(() => {
        if (!antre.current.length) setDitahan(false)
      }, TAMPIL_MIN + 130)
      setKeluar(true)
      setTimeout(() => {
        setTampil(p)
        setKeluar(false)
        if (bunyiRef.current) bunyiPanggil()
      }, 120)
      if (antre.current.length) setTimeout(lanjut, TAMPIL_MIN + 10)
    }

    const lepas = dengar((p) => {
      if (p.jenis === 'hidup' && p.dari === 'kasir') setKasirHidup(Date.now())
      else if (p.jenis === 'panggil') {
        setKasirHidup(Date.now())
        antre.current.push({ nomor: p.nomor, nama: p.nama, kunci: p.pada })
        lanjut()
      }
    })
    const hidup = () => document.visibilityState === 'visible' && kirim({ jenis: 'hidup', dari: 'layar' })
    hidup()
    const i = setInterval(() => {
      hidup()
      setSekarang(Date.now())
    }, INTERVAL_HIDUP)
    const tutup = () => kirim({ jenis: 'tutup', dari: 'layar' })
    window.addEventListener('pagehide', tutup)
    return () => {
      lepas()
      clearInterval(i)
      window.removeEventListener('pagehide', tutup)
    }
  }, [])

  useWakeLock(mulai)

  const mulaiLayar = () => {
    siapkanBunyi()
    document.documentElement.requestFullscreen?.().catch(() => {})
    setMulai(true)
  }

  if (!mulai)
    return (
      <main className="flex h-dvh items-center justify-center bg-white">
        <button type="button" onClick={mulaiLayar} className="h-24 rounded-tombol bg-es px-16 text-4xl font-extrabold text-tinta active:bg-es-tekan">
          Mulai
        </button>
      </main>
    )

  const siap = (data ?? []).filter((t) => t.antrian === 'siap').sort((a, b) => (b.dipanggilPada ?? 0) - (a.dipanggilPada ?? 0))
  const racik = (data ?? []).filter((t) => t.antrian === 'diracik').sort((a, b) => a.dibayarPada - b.dibayarPada)
  const besarDb = siap[0]
  const dariDb = besarDb ? { nomor: besarDb.nomor, nama: labelPesanan(besarDb), kunci: besarDb.dipanggilPada ?? 0 } : null
  // Selama panggilan ditahan, urutan antre yang menang; setelahnya data IndexedDB (benar walau pesan hilang).
  const besar = tampil && (ditahan || !dariDb || tampil.kunci >= dariDb.kunci) ? tampil : dariDb
  const siapLain = siap.filter((t) => t.nomor !== besar?.nomor)
  const lebihSiap = siapLain.length - MAKS_SIAP_LAIN
  const menungguKasir = sekarang - kasirHidup > BATAS_PUTUS
  const kosong = !siap.length && !racik.length && !tampil

  return (
    <div className="flex h-dvh items-center justify-center overflow-hidden bg-white">
      <div style={{ width: LEBAR, height: TINGGI, transform: `scale(${skala})`, transformOrigin: 'center' }} className="relative flex shrink-0 flex-col">
        {kosong ? (
          <main className="flex flex-1 flex-col items-center justify-center gap-11">
            <Blender />
            <h1 className="text-center text-[104px] leading-[112px] font-black">Belum ada antrian.</h1>
            <p className="text-[52px] leading-[60px]">Pesan dulu, yuk. Blendernya sudah siap.</p>
          </main>
        ) : (
          <div className="grid flex-1 grid-cols-[1240px_1fr]">
            <section aria-label="Siap diambil" className="flex h-[1080px] flex-col bg-tinta px-20 py-16 text-white">
              <span className="text-[60px] leading-[70px] font-bold">Silakan ambil</span>
              {besar && (
                <span
                  key={besar.kunci}
                  aria-live="polite"
                  className={cx('block', keluar ? 'scale-[1.03] opacity-0 transition-[opacity,transform] duration-[120ms] ease-out' : 'animate-panggil')}
                >
                  <span className="-ml-[18px] block text-[560px] leading-[540px] font-black text-es">{fmtNomor(besar.nomor)}</span>
                  <span className="block w-[1080px] truncate text-8xl leading-[116px] font-extrabold">{nama(besar.nama)}</span>
                </span>
              )}
              <span className="flex-1" />
              <span className="flex items-end gap-[72px] border-t-2 border-tinta-2 pt-8">
                {siapLain.slice(0, MAKS_SIAP_LAIN).map((t) => (
                  <span key={t.id} className="text-[168px] leading-[160px] font-black">
                    {fmtNomor(t.nomor)}
                  </span>
                ))}
                {lebihSiap > 0 && <span className="pb-6 text-[56px] font-bold text-teks-di-gelap">dan {lebihSiap} lainnya</span>}
              </span>
            </section>
            <section aria-label="Sedang diracik" className="flex h-[1080px] flex-col gap-9 px-[72px] py-16">
              <span className="text-[60px] leading-[70px] font-bold">Sedang diracik</span>
              {racik.slice(0, MAKS_RACIK).map((t) => (
                <span key={t.id} className="animate-masuk text-[200px] leading-[196px] font-black">
                  {fmtNomor(t.nomor)}
                </span>
              ))}
              <span className="flex-1" />
              <span className="text-4xl leading-11 text-teks-kedua">{usaha.nama}</span>
            </section>
          </div>
        )}
        {menungguKasir && <span className="absolute right-8 bottom-6 text-[28px] text-teks-kedua">Menunggu kasir</span>}
      </div>
    </div>
  )
}
