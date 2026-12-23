'use client'
import { useLiveQuery } from 'dexie-react-hooks'
import { useRef, useState } from 'react'
import { teks } from '@/content/teks'
import { bacaCadangan, type FileCadangan } from '@/lib/cadangan'
import { unduhCadangan, unduhCsv } from '@/lib/aksiData'
import { bacaMeta, ubahPengaturan, type Pengaturan } from '@/lib/aksi'
import { usaha } from '@/lib/katalog'
import { usePengaturan, useSekarang, useTablet } from '@/lib/hooks'
import { cx } from '@/lib/cx'
import { toastGagal, useUi } from '@/store/ui'
import { Ikon } from '@/components/Ikon'
import { Sakelar } from '@/components/ui/Sakelar'
import { Tombol } from '@/components/ui/Tombol'
import { KepalaHP } from '@/components/kasir/NavHP'
import { bukaLayarPembeli } from '@/components/antrian/useSaluranKasir'
import { DialogPulihkan, DialogReset } from '@/components/info/DialogData'

const HARI = 24 * 60 * 60 * 1000

function teksCadangan(terakhir: number | undefined, kini: number) {
  if (!terakhir) return 'Belum pernah dicadangkan.'
  const hari = Math.floor((kini - terakhir) / HARI)
  return hari <= 0 ? 'Terakhir dicadangkan hari ini.' : hari === 1 ? 'Terakhir dicadangkan kemarin.' : `Terakhir dicadangkan ${hari} hari lalu.`
}

/** Data dan pengaturan (khusus owner, Milestone 4): cadangan, pulihkan, CSV, reset, cetak dan layar. Dipindah dari Info. */
export function LayarData() {
  const tablet = useTablet()
  const atur = usePengaturan()
  const kini = useSekarang(60_000)
  const toast = useUi((s) => s.tampilkanToast)
  const terakhir = useLiveQuery(() => bacaMeta<number>('terakhirCadang'), [], null as never) as number | undefined | null
  const [dialog, setDialog] = useState<'reset' | { file: FileCadangan } | null>(null)
  const [sibuk, setSibuk] = useState(false)
  const pilihFile = useRef<HTMLInputElement>(null)
  if (tablet === null || terakhir === null) return null

  const sakelarDaftar: { kunci: keyof Pengaturan; nama: string; tabletSaja?: boolean }[] = [
    { kunci: 'cetakStiker', nama: 'Cetak stiker setelah bayar' },
    { kunci: 'cetakStruk', nama: 'Cetak struk juga' },
    { kunci: 'bunyi', nama: 'Bunyi saat nomor dipanggil' },
    { kunci: 'tampilNama', nama: 'Tampilkan nama di layar antrian', tabletSaja: true },
    { kunci: 'kunciOtomatis', nama: `Kunci otomatis setelah ${usaha().kunciOtomatisMenit} menit` },
  ]

  const jalan = (f: () => Promise<unknown>) => async () => {
    setSibuk(true)
    try {
      await f()
    } catch (e) {
      toastGagal(e)
    } finally {
      setSibuk(false)
    }
  }
  const unduh = jalan(async () => {
    await unduhCadangan()
    toast('Cadangan diunduh. Simpan file-nya di tempat yang aman.')
  })
  const csv = (jenis: 'transaksi' | 'gelas') =>
    jalan(async () => {
      const n = await unduhCsv(jenis)
      if (n) toast(`CSV ${jenis} diunduh, ${n} transaksi.`)
    })
  const bacaFile = async (f: File | undefined) => {
    if (!f) return
    try {
      setDialog({ file: bacaCadangan(await f.text()) })
    } catch (e) {
      toastGagal(e)
    }
  }

  const data = (
    <>
      <div className={cx('rounded-tombol bg-ingat-latar font-semibold text-ingat', tablet ? 'px-4 py-3.5 text-[17px] leading-6' : 'px-3.5 py-3 text-base leading-[22px]')}>
        Data hanya ada di browser ini. Tidak ada sinkron dan tidak ada cadangan otomatis.
      </div>
      <div className={tablet ? 'text-[17px] leading-6' : 'text-base leading-[22px]'}>{teksCadangan(terakhir, kini)}</div>
      <Tombol varian="utama" disabled={sibuk} className={cx('font-extrabold', tablet ? 'h-16 text-xl' : 'h-15 text-[19px]')} onClick={unduh}>
        Unduh cadangan
      </Tombol>
      <p className="text-[15px] leading-5 text-teks-kedua">{teks.cadanganPeringatan} Cadangan juga berisi akun, menu, harga, dan foto.</p>
      <Tombol ukuran="lg" disabled={sibuk} onClick={() => pilihFile.current?.click()}>
        Pulihkan dari file
      </Tombol>
      <input
        ref={pilihFile}
        type="file"
        accept="application/json,.json"
        className="hidden"
        aria-hidden="true"
        tabIndex={-1}
        onChange={(e) => {
          bacaFile(e.target.files?.[0])
          e.target.value = ''
        }}
      />
      <div className="flex gap-2">
        <Tombol ukuran="lg" disabled={sibuk} className={cx('flex-1 px-0', tablet && 'text-base')} onClick={csv('transaksi')}>
          CSV transaksi
        </Tombol>
        <Tombol ukuran="lg" disabled={sibuk} className={cx('flex-1 px-0', tablet && 'text-base')} onClick={csv('gelas')}>
          CSV gelas
        </Tombol>
      </div>
    </>
  )

  const reset = (
    <>
      <p className={cx('text-teks-kedua', tablet ? 'text-base leading-[22px]' : 'text-[15px] leading-5')}>
        Reset mengganti transaksi, antrian, kas, dan stamp di perangkat ini dengan data contoh. Menu, harga, dan akun tidak berubah.
      </p>
      <Tombol varian="batal" ukuran="lg" ikon={<Ikon nama="hapus" ukuran={20} />} onClick={() => setDialog('reset')}>
        Reset data demo
      </Tombol>
    </>
  )

  const sakelar = sakelarDaftar
    .filter((x) => tablet || !x.tabletSaja)
    .map((x) => (
      <div key={x.kunci} className={cx('flex items-center justify-between gap-4 border-garis', tablet ? 'min-h-15 border-b text-lg leading-[22px]' : 'min-h-[58px] border-t text-[17px] leading-[22px]')}>
        <span>{x.nama}</span>
        <Sakelar label={x.nama} nyala={atur[x.kunci]} onUbah={(v) => ubahPengaturan({ [x.kunci]: v }).catch(toastGagal)} />
      </div>
    ))

  const layarAntrian = (
    <div className="flex flex-col gap-2.5 pt-[18px]">
      <Tombol ukuran="lg" onClick={bukaLayarPembeli}>
        Buka layar antrian
      </Tombol>
      <p className="text-base leading-[22px] text-teks-kedua">Butuh laptop atau PC dengan dua monitor, di browser yang sama. Di tablet, nomor besar tampil saat Panggil.</p>
    </div>
  )

  const dialogEl =
    dialog === 'reset' ? (
      <DialogReset tablet={tablet} onTutup={() => setDialog(null)} />
    ) : dialog ? (
      <DialogPulihkan file={dialog.file} tablet={tablet} onTutup={() => setDialog(null)} />
    ) : null

  if (tablet)
    return (
      <main className="grid min-h-0 flex-1 grid-cols-2 gap-9 overflow-y-auto px-7 py-5">
        <section className="flex max-w-[560px] flex-col gap-3.5">
          <h1 className="text-2xl leading-[30px] font-extrabold">Data</h1>
          {data}
          <div className="min-h-6 flex-1" />
          {reset}
        </section>
        <section className="flex max-w-[560px] flex-col">
          <h2 className="text-2xl leading-[30px] font-extrabold">Cetak dan layar</h2>
          {sakelar}
          {layarAntrian}
        </section>
        {dialogEl}
      </main>
    )
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <KepalaHP judul="Data" />
      <main className="flex min-h-0 flex-1 flex-col gap-7 overflow-y-auto px-4 pb-5">
        <section className="flex flex-col gap-2.5">{data}</section>
        <section>
          <h2 className="pb-2 text-[21px] leading-[27px] font-extrabold">Cetak dan layar</h2>
          {sakelar}
          <p className="border-t border-garis pt-3 text-[15px] leading-5 text-teks-kedua">Layar antrian dibuka dari laptop atau PC dengan dua monitor. Di HP, nomor besar tampil saat Panggil.</p>
        </section>
        <section className="flex flex-col gap-2.5">{reset}</section>
      </main>
      {dialogEl}
    </div>
  )
}
