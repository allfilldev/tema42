'use client'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { namaBahan } from '@/content/menu'
import { gantiMenu } from '@/lib/aksi'
import { daftarPengganti } from '@/lib/gantiMenu'
import { gelasAktif } from '@/lib/laporan'
import { stop } from '@/lib/bahan'
import { kanalById } from '@/lib/harga'
import { judulGelas, ringkasKustom } from '@/lib/gelas'
import { labelPesanan, namaMetode } from '@/lib/label'
import { angka, nomor as fmtNomor, rp } from '@/lib/format'
import { cetakStiker } from '@/lib/cetak'
import { cx } from '@/lib/cx'
import { toastGagal, useUi } from '@/store/ui'
import { Dialog } from '@/components/ui/Dialog'
import { tutupUntukPindah } from '@/components/ui/Lapisan'
import { Sheet } from '@/components/ui/Sheet'
import { Pita } from '@/components/ui/Pita'
import { Tombol } from '@/components/ui/Tombol'
import type { BahanId, Gelas, Transaksi } from '@/lib/tipe'

/** Gelas yang perlu diganti: pesanan Menunggu yang memakai bahan habis. Yang sudah Diracik tidak ditandai (PRD 5.7). */
export function gelasPerluGanti(t: Transaksi, habis: readonly BahanId[]): Gelas[] {
  if (t.status !== 'lunas' || t.antrian !== 'menunggu') return []
  return gelasAktif(t).filter((g) => stop(g, habis).length > 0)
}

/** Pita "Mangga habis. 021 dan 023 sudah dibayar dan memakai mangga." dengan tombol Ganti menu. */
export function PitaGantiMenu({ data, habis, tablet, onGanti }: { data: Transaksi[]; habis: readonly BahanId[]; tablet: boolean; onGanti: (t: Transaksi) => void }) {
  const kena = data.filter((t) => gelasPerluGanti(t, habis).length)
  if (!kena.length) return null
  const bahan = [...new Set(kena.flatMap((t) => gelasPerluGanti(t, habis).flatMap((g) => stop(g, habis))))]
  const namaB = bahan.map((b) => namaBahan[b]).join(' dan ')
  const nomor = kena.map((t) => fmtNomor(t.nomor))
  const teks =
    kena.length === 1
      ? `${namaB} habis. ${nomor[0]} masih memakai ${namaB.toLowerCase()}.`
      : `${namaB} habis. ${nomor.slice(0, -1).join(', ')} dan ${nomor[nomor.length - 1]} sudah dibayar dan memakai ${namaB.toLowerCase()}.`
  return (
    <Pita
      className={tablet ? 'py-2 text-lg font-bold' : 'mb-2.5 px-3 py-2 text-base leading-5 font-bold'}
      aksi={
        <Tombol className={tablet ? '' : 'px-3.5'} onClick={() => onGanti(kena[kena.length - 1])}>
          Ganti menu
        </Tombol>
      }
    >
      {teks}
    </Pita>
  )
}

/** Dialog ganti menu setelah dibayar (PRD 5.8, canvas Tuang-Ganti-Menu dan Tuang-Ganti-Menu-Ojol). */
export function DialogGantiMenu({ t, habis, tablet, onTutup }: { t: Transaksi; habis: readonly BahanId[]; tablet: boolean; onTutup: () => void }) {
  const router = useRouter()
  const toast = useUi((s) => s.tampilkanToast)
  const [trx, setTrx] = useState(t)
  const [pilih, setPilih] = useState(0)
  const [sibuk, setSibuk] = useState(false)
  const lama = gelasPerluGanti(trx, habis)[0]
  if (!lama) return null
  const daftar = daftarPengganti(lama, trx.kanal, habis)
  const p = daftar[Math.min(pilih, daftar.length - 1)]
  const aplikasi = trx.bayar.metode === 'aplikasi'
  const kustom = ringkasKustom(lama)
  const kanal = kanalById(trx.kanal)

  const judul = `Ganti ${judulGelas(lama)}`
  const sub = `${fmtNomor(trx.nomor)}, ${labelPesanan(trx)}. Sudah dibayar ${aplikasi ? 'lewat aplikasi' : `${rp(trx.total)} ${namaMetode(trx.bayar.metode).toLowerCase()}`}.`
  const aturan = `Hanya menu seharga sama atau lebih murah${trx.kanal !== 'ambil' ? `, memakai harga ${kanal.nama}` : ''}.${kustom ? ` ${kustom.charAt(0).toUpperCase() + kustom.slice(1)} tetap dipakai.` : ''}`

  const simpan = async () => {
    if (!p) return
    setSibuk(true)
    try {
      const h = await gantiMenu({ trxId: trx.id, gelasId: lama.id, slugBaru: p.gelas.menu })
      cetakStiker(h.transaksi, [h.gelas.id])
      toast(`${judulGelas(lama)} di ${fmtNomor(trx.nomor)} diganti ${judulGelas(h.gelas)}.`)
      // Bila pesanan ini masih punya gelas yang habis, lanjut ke gelas berikutnya.
      if (gelasPerluGanti(h.transaksi, habis).length) {
        setTrx(h.transaksi)
        setPilih(0)
        setSibuk(false)
      } else onTutup()
    } catch (e) {
      toastGagal(e)
      setSibuk(false)
    }
  }
  const batalkan = () => {
    // Riwayat menggantikan entri riwayat dialog ini.
    tutupUntukPindah()
    onTutup()
    router.replace(`/kasir/riwayat?trx=${encodeURIComponent(trx.id)}&batal=bahan-habis`)
  }

  const daftarPilihan = (
    <div role="group" aria-label="Menu pengganti" className={cx('grid grid-cols-2 gap-2 overflow-y-auto', tablet ? 'max-h-[340px]' : '')}>
      {daftar.map((x, i) => (
        <button
          key={x.gelas.menu}
          type="button"
          aria-pressed={i === pilih}
          onClick={() => setPilih(i)}
          className={cx(
            'min-w-0 shrink-0 rounded-ubin text-left font-bold',
            tablet ? 'h-19 px-4 text-lg leading-[22px]' : 'h-16 px-3 text-[17px] leading-[21px]',
            i === pilih ? 'border-2 border-tinta bg-permukaan' : 'border-[1.5px] border-tepi bg-white',
          )}
        >
          {judulGelas(x.gelas)}
          <span className={cx('block font-medium', tablet ? 'text-base' : 'text-[15px] leading-[19px]')}>{angka(x.gelas.harga)}</span>
        </button>
      ))}
      {!daftar.length && <p className="col-span-2 text-base text-teks-kedua">Tidak ada menu pengganti yang bahannya ada dan harganya tidak lebih mahal.</p>}
    </div>
  )

  const selisih = aplikasi ? (
    <>
      <div className={tablet ? 'text-2xl leading-[30px] font-extrabold' : 'text-xl leading-[26px] font-extrabold'}>Tidak ada uang tunai keluar</div>
      <div className={cx('text-teks-kedua', tablet ? 'text-base leading-[22px]' : 'text-[15px] leading-5')}>Selisih pesanan ojol diurus lewat aplikasinya.</div>
    </>
  ) : (
    <>
      {tablet ? (
        <>
          <div className="text-lg text-teks-kedua">Kembalikan tunai</div>
          <div aria-live="polite" className="text-[60px] leading-16 font-black">
            {rp(p?.selisih ?? 0)}
          </div>
        </>
      ) : (
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-lg font-bold">Kembalikan tunai</span>
          <span aria-live="polite" className="text-[38px] leading-11 font-black">
            {rp(p?.selisih ?? 0)}
          </span>
        </div>
      )}
      <div className={cx('text-teks-kedua', tablet ? 'text-base leading-[22px]' : 'text-[15px] leading-5')}>
        Tercatat di transaksi {fmtNomor(trx.nomor)} dan mengurangi uang di laci.
      </div>
    </>
  )

  if (tablet)
    return (
      <Dialog label="Ganti menu" onTutup={onTutup} className="grid w-[940px] grid-cols-[minmax(0,1fr)_360px] gap-8">
        <div className="flex min-w-0 flex-col gap-4">
          <div>
            <h2 className="text-[28px] leading-[34px] font-extrabold">{judul}</h2>
            <p className="text-[17px] leading-6 text-teks-kedua">{sub}</p>
          </div>
          {daftarPilihan}
          <p className="text-base leading-[22px] text-teks-kedua">{aturan}</p>
        </div>
        <div className="flex flex-col gap-3">
          {selisih}
          <div className="flex-1" />
          <Tombol varian="utama" disabled={sibuk || !p} className="h-18 text-xl font-extrabold" onClick={simpan}>
            Ganti, cetak stiker
          </Tombol>
          <Tombol varian="batal" ukuran="lg" className="text-[17px]" onClick={batalkan}>
            Batalkan transaksi
          </Tombol>
          <Tombol varian="teks" className="h-12 text-[17px]" onClick={onTutup}>
            Nanti dulu
          </Tombol>
        </div>
      </Dialog>
    )
  return (
    <Sheet label="Ganti menu" onTutup={onTutup} tinggi="max-h-[92%]">
      <div className="shrink-0">
        <h2 className="text-2xl leading-[30px] font-extrabold">{judul}</h2>
        <p className="text-base leading-[22px] text-teks-kedua">{sub}</p>
      </div>
      {daftarPilihan}
      <p className="shrink-0 text-[15px] leading-5 text-teks-kedua">{aturan}</p>
      <div className="shrink-0 border-t border-garis pt-3">{selisih}</div>
      <div className="sticky -bottom-4 -mx-4 -mb-4 flex shrink-0 flex-col gap-2 bg-white px-4 pt-2.5 pb-4">
        <Tombol varian="utama" disabled={sibuk || !p} className="h-15 text-xl font-extrabold" onClick={simpan}>
          Ganti, cetak stiker
        </Tombol>
        <div className="flex gap-2">
          <Tombol className="h-13 flex-1 px-0" onClick={onTutup}>
            Nanti dulu
          </Tombol>
          <Tombol varian="batal" className="h-13 flex-1 px-0" onClick={batalkan}>
            Batalkan transaksi
          </Tombol>
        </div>
      </div>
    </Sheet>
  )
}
