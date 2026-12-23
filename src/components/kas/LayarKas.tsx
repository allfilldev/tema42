'use client'
import { useLiveQuery } from 'dexie-react-hooks'
import Link from 'next/link'
import { useState } from 'react'
import { usaha } from '@/content/usaha'
import { db } from '@/lib/db'
import { catatKas } from '@/lib/aksi'
import { ketikNominal } from '@/lib/keypad'
import { angka, rp } from '@/lib/format'
import { formatJam } from '@/lib/waktu'
import { useShiftTerbuka, useTablet } from '@/lib/hooks'
import { cx } from '@/lib/cx'
import { toastGagal, useUi } from '@/store/ui'
import { Keypad } from '@/components/ui/Keypad'
import { Tombol } from '@/components/ui/Tombol'
import { KepalaHP } from '@/components/kasir/NavHP'
import type { Kas } from '@/lib/tipe'

const ON = 'border-tinta bg-tinta text-white'
const OFF = 'border-tepi bg-white text-tinta'
const JENIS: { id: Kas['jenis']; nama: string }[] = [
  { id: 'keluar', nama: 'Kas keluar' },
  { id: 'masuk', nama: 'Kas masuk' },
]
const CATATAN = 'Ikut dihitung saat tutup shift, tidak masuk penjualan.'

/** Kas keluar dan masuk (PRD 5.14, canvas Tuang-Kas dan Tuang-HP-Kas). */
export function LayarKas() {
  const tablet = useTablet()
  const shift = useShiftTerbuka()
  const toast = useUi((s) => s.tampilkanToast)
  const [jenis, setJenis] = useState<Kas['jenis']>('keluar')
  const [chip, setChip] = useState<string | null>(null)
  const [lain, setLain] = useState('')
  const [n, setN] = useState(0)
  const [sibuk, setSibuk] = useState(false)
  const s = shift && shift !== 'memuat' ? shift : undefined
  const daftar = useLiveQuery(async () => (s ? (await db().kas.where('shiftId').equals(s.id).toArray()).sort((a, b) => b.pada - a.pada) : []), [s?.id], [] as Kas[])

  if (tablet === null || !s) return null
  const keterangan = (chip ?? lain).trim()
  const namaJenis = JENIS.find((j) => j.id === jenis)!.nama
  const label = !n ? 'Isi nominal dulu' : !keterangan ? 'Pilih keterangan dulu' : `Simpan ${namaJenis.toLowerCase()} ${rp(n)}`

  const pilihChip = (c: string) => {
    setChip(c)
    setLain('')
    // Tambah receh berarti uang masuk ke laci, selain itu uang keluar (canvas Tuang-HP-Kas).
    setJenis(c === 'Tambah receh' ? 'masuk' : 'keluar')
  }
  const simpan = async () => {
    if (!n || !keterangan) return
    setSibuk(true)
    try {
      await catatKas({ jenis, nominal: n, keterangan })
      toast(`${namaJenis} ${keterangan} ${rp(n)} dicatat.`)
      setN(0)
      setChip(null)
      setLain('')
    } catch (e) {
      toastGagal(e)
    } finally {
      setSibuk(false)
    }
  }

  const tombolJenis = (
    <div role="group" aria-label="Jenis kas" className={cx('grid shrink-0 grid-cols-2', tablet ? 'gap-2' : 'gap-1.5')}>
      {JENIS.map((j) => (
        <button
          key={j.id}
          type="button"
          aria-pressed={jenis === j.id}
          onClick={() => setJenis(j.id)}
          className={cx('rounded-tombol border-[1.5px] px-1.5 text-[17px] font-bold', tablet ? 'h-15' : 'h-13', jenis === j.id ? ON : OFF)}
        >
          {j.nama}
        </button>
      ))}
    </div>
  )
  const nominal = (
    <div aria-live="polite" className={cx('shrink-0 font-black', tablet ? 'text-[72px] leading-20' : 'text-5xl leading-[54px] font-extrabold')}>
      {rp(n)}
    </div>
  )
  const chips = (
    <div role="group" aria-label="Keterangan" className="grid shrink-0 grid-cols-2 gap-2">
      {usaha.chipKas.map((c) => (
        <button
          key={c}
          type="button"
          aria-pressed={chip === c}
          onClick={() => pilihChip(c)}
          className={cx('rounded-tombol border-[1.5px] px-1.5 font-bold', tablet ? 'h-14 text-[17px]' : 'h-12 text-base', chip === c ? ON : OFF)}
        >
          {c}
        </button>
      ))}
    </div>
  )
  const input = (
    <input
      aria-label="Keterangan lain"
      placeholder="Keterangan lain"
      maxLength={40}
      value={lain}
      onChange={(e) => {
        setLain(e.target.value)
        setChip(null)
      }}
      className={cx('w-full min-w-0 shrink-0 rounded-tombol border-[1.5px] border-tepi bg-white px-3.5 font-semibold', tablet ? 'h-14 text-lg' : 'h-12.5 text-[17px]')}
    />
  )
  const keypad = (
    <Keypad
      kiriBawah="000"
      tinggi={tablet ? 'h-[clamp(64px,11dvh,88px)]' : 'h-13'}
      onTekan={(k) => setN((v) => ketikNominal(v, k))}
      className={cx(tablet ? 'gap-2 [&>button]:text-2xl' : 'shrink-0 gap-1.5 [&>button]:text-[22px]')}
    />
  )
  const tombolSimpan = (
    <Tombol varian="utama" disabled={!n || !keterangan || sibuk} className={tablet ? 'h-19 shrink-0 text-[22px] font-extrabold' : 'h-15 flex-1 text-[19px] font-extrabold'} onClick={simpan}>
      {label}
    </Tombol>
  )
  const daftarKas = daftar.length ? (
    daftar.map((k) => (
      <Link
        key={k.id}
        href={`/kasir/riwayat?trx=${encodeURIComponent(k.id)}`}
        className={cx('grid grid-cols-[56px_minmax(0,1fr)_auto] items-center gap-2.5 border-garis text-[17px] text-tinta no-underline', tablet ? 'min-h-15 border-b' : 'min-h-14 border-t')}
      >
        <span className="text-teks-kedua">{formatJam(k.pada)}</span>
        <span className={cx('leading-5 font-bold', k.batal && 'line-through')}>
          {k.keterangan}
          <span className="block text-[15px] leading-[18px] font-medium text-teks-kedua no-underline">{k.batal ? 'Dibatalkan' : k.jenis === 'masuk' ? 'Kas masuk' : 'Kas keluar'}</span>
        </span>
        <span className={cx('font-bold', k.batal && 'text-teks-kedua line-through')}>
          {k.jenis === 'masuk' ? '+' : '−'}
          {angka(k.nominal)}
        </span>
      </Link>
    ))
  ) : (
    <p className="py-3 text-[17px] text-teks-kedua">Belum ada kas di shift ini.</p>
  )

  if (tablet)
    return (
      <div className="flex min-h-0 flex-1">
        <main className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_280px] gap-6 overflow-y-auto px-7 pt-6 pb-7 xl:grid-cols-[minmax(0,1fr)_340px] xl:gap-8">
          <div className="flex min-w-0 flex-col gap-5">
            {tombolJenis}
            {nominal}
            {chips}
            {input}
            <div className="flex-1" />
            {tombolSimpan}
          </div>
          <div className="self-end">{keypad}</div>
        </main>
        <aside className="flex w-[320px] shrink-0 flex-col gap-1 overflow-y-auto border-l border-garis p-6 xl:w-[400px]">
          <h2 className="mb-2 text-[22px] font-extrabold">Kas di shift ini</h2>
          {daftarKas}
          <div className="flex-1" />
          <p className="pt-3 text-base leading-[22px] text-teks-kedua">{CATATAN}</p>
        </aside>
      </div>
    )

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <KepalaHP judul="Kas" />
      <main className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto px-4 pb-3">
        {tombolJenis}
        {nominal}
        {chips}
        {input}
        {keypad}
        <h2 className="mt-2 text-[19px] leading-6 font-extrabold">Kas di shift ini</h2>
        <div>{daftarKas}</div>
        <p className="text-[15px] leading-5 text-teks-kedua">{CATATAN}</p>
      </main>
      <div className="flex shrink-0 border-t border-garis px-4 pt-2.5 pb-4">{tombolSimpan}</div>
    </div>
  )
}
