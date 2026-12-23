'use client'
import { usaha } from '@/lib/katalog'
import { useLiveQuery } from 'dexie-react-hooks'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { db } from '@/lib/db'
import { hitungLaciSekarang, tutupShift } from '@/lib/aksi'
import { kunciPecahan, totalPecahan } from '@/lib/shift'
import { ketikNominal } from '@/lib/keypad'
import { kunciLayar, masukSesi, sesi } from '@/lib/kunci'
import { cetakRingkasanShift } from '@/lib/cetak'
import { angka, ribuan, rp } from '@/lib/format'
import { formatJam } from '@/lib/waktu'
import { useSekarang, useTablet } from '@/lib/hooks'
import { cx } from '@/lib/cx'
import { toastGagal } from '@/store/ui'
import { Keypad } from '@/components/ui/Keypad'
import { Pita } from '@/components/ui/Pita'
import { Segmen } from '@/components/ui/Segmen'
import { kelasTombol, TautanTombol, Tombol } from '@/components/ui/Tombol'
import { KepalaHP } from '@/components/kasir/NavHP'

type Cara = 'pecahan' | 'total'
const CARA: { id: Cara; nama: string }[] = [
  { id: 'pecahan', nama: 'Per pecahan' },
  { id: 'total', nama: 'Total langsung' },
]
const nilaiPecahan = (k: string) => (k === 'koin' ? usaha().koin : Number(k))
const kosong = () => Object.fromEntries(kunciPecahan().map((k) => [k, 0])) as Record<string, number>

/** Pesanan lunas yang belum diambil, di tanggal mana pun. */
const useMasihAntre = () => useLiveQuery(() => db().transaksi.filter((t) => t.status === 'lunas' && t.antrian !== 'diambil').count(), [], 0)

/** Tutup shift (PRD 5.14, 6.4, canvas Tuang-Tutup-Shift dan Tuang-HP-Tutup-Shift). */
export function LayarTutupShift() {
  const tablet = useTablet()
  const router = useRouter()
  const kini = useSekarang(30_000)
  const data = useLiveQuery(() => hitungLaciSekarang(), [])
  const antre = useMasihAntre()
  const [cara, setCara] = useState<Cara>('pecahan')
  const [pecahan, setPecahan] = useState(kosong)
  const [total, setTotal] = useState(0)
  const [disentuh, setDisentuh] = useState(false)
  const [catatan, setCatatan] = useState('')
  const [sibuk, setSibuk] = useState(false)

  if (tablet === null || !data) return null
  const { shift, rincian: r } = data
  const dihitung = cara === 'pecahan' ? totalPecahan(pecahan) : total
  const sel = dihitung - r.seharusnya
  const ubahLembar = (k: string, d: number) => {
    setDisentuh(true)
    setPecahan((p) => ({ ...p, [k]: Math.max(0, Math.min(999, (p[k] ?? 0) + d)) }))
  }

  const tutup = async () => {
    setSibuk(true)
    // Kunci dulu supaya penjaga rute langsung ke Login, bukan ke Buka shift.
    const lama = sesi()
    kunciLayar()
    try {
      const s = await tutupShift(cara === 'pecahan' ? { pecahan, catatan } : { dihitung: total, catatan })
      router.replace('/')
      // Ringkasan shift dicetak di kertas 58 mm. Area cetak ada di layout akar, jadi tetap ada setelah pindah ke Login.
      cetakRingkasanShift(s).catch(() => undefined)
    } catch (e) {
      if (lama) masukSesi({ id: lama.akunId, nama: lama.nama, role: lama.role })
      toastGagal(e)
      setSibuk(false)
    }
  }

  const pita = antre > 0 && (
    <Pita
      className={tablet ? '' : 'px-3 pl-4 text-base leading-5'}
      aksi={
        <TautanTombol href="/kasir/antrian" className={tablet ? '' : 'px-3.5'}>
          Lihat antrian
        </TautanTombol>
      }
    >
      {antre} pesanan masih di antrian.
    </Pita>
  )

  const baris = kunciPecahan().map((k) => (
    <div
      key={k}
      className={cx(
        'grid items-center border-b border-garis',
        tablet ? 'h-[62px] grid-cols-[120px_48px_72px_48px_minmax(0,1fr)] gap-2.5 text-xl' : 'h-[58px] grid-cols-[minmax(0,1fr)_48px_36px_48px_84px] text-[17px]',
      )}
    >
      <span className="font-bold">{k === 'koin' ? `Koin ${angka(usaha().koin)}` : angka(Number(k))}</span>
      <button type="button" aria-label={`Kurangi ${k === 'koin' ? 'koin' : angka(Number(k))}`} onClick={() => ubahLembar(k, -1)} className={kelasTombol('garis', 'md', 'w-12 px-0 text-2xl')}>
        −
      </button>
      <span aria-live="polite" className={cx('text-center font-bold', !tablet && 'text-lg')}>
        {pecahan[k]}
      </span>
      <button type="button" aria-label={`Tambah ${k === 'koin' ? 'koin' : angka(Number(k))}`} onClick={() => ubahLembar(k, 1)} className={kelasTombol('garis', 'md', 'w-12 px-0 text-2xl')}>
        +
      </button>
      <span className="text-right">{angka(nilaiPecahan(k) * (pecahan[k] ?? 0))}</span>
    </div>
  ))

  const totalLangsung = (
    <div className={cx('flex flex-col gap-3', tablet ? 'max-w-[440px] pt-2' : '')}>
      <div aria-live="polite" className={cx('flex items-center justify-end rounded-tombol border-[1.5px] border-tepi px-4 font-extrabold', tablet ? 'h-20 text-[40px]' : 'h-16 text-[32px]')}>
        {rp(total)}
      </div>
      <Keypad
        kiriBawah="000"
        tinggi={tablet ? 'h-[clamp(56px,9dvh,76px)]' : 'h-14'}
        onTekan={(k) => {
          setDisentuh(true)
          setTotal((v) => ketikNominal(v, k))
        }}
        className="gap-2 [&>button]:text-2xl"
      />
    </div>
  )

  const segmen = <Segmen label="Cara menghitung" pilihan={CARA} nilai={cara} onPilih={setCara} className={tablet ? 'w-[340px]' : 'mb-2'} />

  const dihitungEl = (
    <div className={cx('flex justify-between', tablet ? 'items-center pt-3' : 'mt-3.5 items-baseline')}>
      <span className={cx('text-teks-kedua', tablet ? 'text-xl' : 'text-lg')}>Dihitung</span>
      <span className={cx('font-black', tablet ? 'text-[44px] leading-[52px]' : 'text-[34px] leading-10')}>{rp(dihitung)}</span>
    </div>
  )

  const rinci = (kiri: string, kanan: number, key?: number) => (
    <div key={key} className={cx('flex items-start justify-between gap-3', tablet ? 'text-[19px] leading-[22px]' : 'text-[17px] leading-6')}>
      <span>{kiri}</span>
      <span className="font-bold whitespace-nowrap">{ribuan(kanan)}</span>
    </div>
  )

  const labelSel = !disentuh ? 'Hitung uang di laci dulu' : sel < 0 ? 'Selisih kurang' : sel > 0 ? 'Selisih lebih' : 'Pas, tidak ada selisih'
  const panel = (
    <>
      <div className={cx('text-teks-di-gelap', tablet ? 'mb-0.5 text-lg' : 'text-base leading-[22px]')}>
        {shift.kasir}, shift {shift.urutan}, {formatJam(shift.dibukaPada)} sampai {formatJam(kini)}
      </div>
      {rinci('Modal awal', r.modalAwal)}
      {rinci('Tunai dari pembayaran', r.tunai)}
      {r.kembali.map((k, i) => rinci(`Dikembalikan, ${k.label}`, -k.nominal, i))}
      {rinci('Kas masuk', r.kasMasuk)}
      {rinci('Kas keluar', -r.kasKeluar)}
      <div className={cx('flex justify-between border-t border-garis-gelap font-extrabold', tablet ? 'pt-3 text-2xl' : 'pt-2.5 text-xl leading-[26px]')}>
        <span>Seharusnya di laci</span>
        <span>{ribuan(r.seharusnya)}</span>
      </div>
      {tablet && <div className="flex-1" />}
      <div className={cx(tablet ? 'text-[22px] font-semibold' : 'mt-3 text-lg font-bold')}>{labelSel}</div>
      {disentuh && (
        <div aria-live="polite" className={cx('font-black', tablet ? 'text-[clamp(44px,7dvh,76px)] leading-[1.05]' : 'text-[52px] leading-14', sel < 0 ? 'text-kurang' : 'text-es')}>
          {rp(Math.abs(sel))}
        </div>
      )}
      <input
        aria-label="Catatan selisih"
        placeholder="Catatan selisih, boleh kosong"
        maxLength={80}
        value={catatan}
        onChange={(e) => setCatatan(e.target.value)}
        className={cx(
          'w-full min-w-0 shrink-0 rounded-tombol border-[1.5px] border-tepi bg-transparent px-3.5 text-[17px] text-white placeholder:text-placeholder-redup',
          tablet ? 'h-13' : 'mt-1.5 h-[54px]',
        )}
      />
      {!tablet && <div className="flex-1" />}
      <div className={cx('text-teks-di-gelap', tablet ? 'text-lg' : 'text-base leading-[22px]')}>Blender istirahat. Sampai besok.</div>
      <div className={cx('flex', tablet ? 'gap-2.5' : 'gap-2')}>
        <TautanTombol href="/kasir/laporan" className={cx('border-[1.5px] border-tepi bg-transparent! text-white! active:bg-tinta-2!', tablet ? 'h-[clamp(56px,8.5dvh,72px)] text-lg' : 'h-16 px-3.5 text-[17px]')}>
          Ringkasan
        </TautanTombol>
        <Tombol varian="utama" disabled={!disentuh || sibuk} className={cx('flex-1 font-extrabold', tablet ? 'h-[clamp(56px,8.5dvh,72px)] text-[22px]' : 'h-16 text-[21px]')} onClick={tutup}>
          Tutup shift
        </Tombol>
      </div>
    </>
  )

  if (tablet)
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        {pita}
        <div className="flex min-h-0 flex-1">
          <main className="flex min-w-0 flex-1 flex-col overflow-y-auto px-7 pt-[18px] pb-5">
            <div className="mb-1.5 flex items-center justify-between gap-4">
              <h1 className="text-[26px] leading-[34px] font-extrabold">Hitung uang di laci</h1>
              {segmen}
            </div>
            {cara === 'pecahan' ? baris : totalLangsung}
            <div className="flex-1" />
            {dihitungEl}
          </main>
          <aside className="flex w-[400px] shrink-0 flex-col gap-[clamp(6px,1.2dvh,11px)] overflow-y-auto bg-tinta px-7 pt-[clamp(14px,2.6dvh,22px)] pb-5 text-white xl:w-[480px] xl:px-8">{panel}</aside>
        </div>
      </div>
    )

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <KepalaHP judul="Tutup shift" />
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        {pita}
        <main className="shrink-0 px-4 pt-4 pb-[18px]">
          <h2 className="mb-1.5 text-[21px] leading-[27px] font-extrabold">Hitung uang di laci</h2>
          {segmen}
          {cara === 'pecahan' ? baris : totalLangsung}
          {dihitungEl}
        </main>
        <section className="flex flex-1 flex-col gap-2 bg-tinta px-4 pt-5 pb-4 text-white">{panel}</section>
      </div>
    </div>
  )
}
