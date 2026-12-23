'use client'
import { useState, type ReactNode } from 'react'
import { pulihkan, ringkasCadangan, type FileCadangan } from '@/lib/cadangan'
import { resetDemo } from '@/lib/aksiData'
import { kembalikanKatalogBawaan } from '@/lib/aksi'
import { formatTanggal, formatWaktuPanjang } from '@/lib/waktu'
import { useKeranjang } from '@/store/keranjang'
import { toastGagal, useUi } from '@/store/ui'
import { Ikon } from '@/components/Ikon'
import { Dialog } from '@/components/ui/Dialog'
import { Sheet } from '@/components/ui/Sheet'
import { Tombol } from '@/components/ui/Tombol'

/** Kerangka konfirmasi bergaya Tuang-Batalkan (PRD 5.18). */
export function Konfirmasi({ label, judul, tablet, onTutup, children, aksi }: { label: string; judul: string; tablet: boolean; onTutup: () => void; children: ReactNode; aksi: ReactNode }) {
  const isi = (
    <>
      <h2 className={tablet ? 'text-[30px] leading-9 font-extrabold' : 'text-[26px] leading-8 font-extrabold'}>{judul}</h2>
      {children}
      <div className={tablet ? 'flex justify-between gap-2.5' : 'flex gap-2.5'}>
        <Tombol className={tablet ? 'h-16 text-lg' : 'h-15 text-[17px]'} onClick={onTutup}>
          Tidak jadi
        </Tombol>
        {aksi}
      </div>
    </>
  )
  return tablet ? (
    <Dialog label={label} onTutup={onTutup} className="w-[620px]">
      {isi}
    </Dialog>
  ) : (
    <Sheet label={label} onTutup={onTutup} className="gap-4 pt-5">
      {isi}
    </Sheet>
  )
}

const tanggalCadangan = (iso: string) => {
  const t = Date.parse(iso)
  return Number.isNaN(t) ? iso : formatWaktuPanjang(t)
}

/** Pulihkan: ringkasan isi file, lalu "Ganti semua data di perangkat ini" (PRD 5.15, S17). */
export function DialogPulihkan({ file, tablet, onTutup }: { file: FileCadangan; tablet: boolean; onTutup: () => void }) {
  const toast = useUi((s) => s.tampilkanToast)
  const [sibuk, setSibuk] = useState(false)
  const r = ringkasCadangan(file)
  const jalan = async () => {
    setSibuk(true)
    try {
      await pulihkan(file)
      useKeranjang.getState().kosongkan()
      toast(`Data dipulihkan: ${r.transaksi} transaksi.`)
      onTutup()
    } catch (e) {
      toastGagal(e)
      setSibuk(false)
    }
  }
  const teks = tablet ? 'text-[17px] leading-6' : 'text-base leading-[22px]'
  return (
    <Konfirmasi
      label="Pulihkan dari file"
      judul="Pulihkan dari file ini?"
      tablet={tablet}
      onTutup={onTutup}
      aksi={
        <Tombol varian="batal" disabled={sibuk} ikon={<Ikon nama="peringatan" ukuran={20} />} className={tablet ? 'h-16 text-lg' : 'h-15 flex-1 px-3 text-base'} onClick={jalan}>
          Ganti semua data di perangkat ini
        </Tombol>
      }
    >
      <dl className={`grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 rounded-tombol bg-permukaan p-4 ${teks}`}>
        <dt className="text-teks-kedua">Dibuat</dt>
        <dd className="font-bold">{tanggalCadangan(r.dibuat)}</dd>
        <dt className="text-teks-kedua">Isi</dt>
        <dd className="font-bold">
          {r.transaksi} transaksi, {r.shift} shift, {r.kas} catatan kas, {r.stamp} kartu stamp
        </dd>
        <dt className="text-teks-kedua">Usaha</dt>
        <dd className="font-bold">
          {r.menu} menu dijual, {r.foto} foto, {r.akun ? `${r.akun} akun` : 'akun di perangkat ini tetap dipakai'}
        </dd>
        {r.dari && r.sampai && (
          <>
            <dt className="text-teks-kedua">Tanggal</dt>
            <dd className="font-bold">{r.dari === r.sampai ? formatTanggal(r.dari) : `${formatTanggal(r.dari)} sampai ${formatTanggal(r.sampai)}`}</dd>
          </>
        )}
      </dl>
      <p className={`text-teks-kedua ${teks}`}>Semua data di perangkat ini dihapus dan diganti isi file, termasuk menu, harga, dan akun. Keranjang yang belum dibayar ikut dikosongkan. Bila akunmu tidak ada di file, layar terkunci dan kamu masuk lagi dengan PIN dari file.</p>
    </Konfirmasi>
  )
}

/** Reset data demo: ketik RESET (PRD 5.15, konfirmasi dua langkah). */
export function DialogReset({ tablet, onTutup }: { tablet: boolean; onTutup: () => void }) {
  const toast = useUi((s) => s.tampilkanToast)
  const [ketik, setKetik] = useState('')
  const [sibuk, setSibuk] = useState(false)
  const siap = ketik.trim().toUpperCase() === 'RESET'
  const jalan = async () => {
    setSibuk(true)
    try {
      await resetDemo()
      toast('Data demo dimuat ulang.')
      onTutup()
    } catch (e) {
      toastGagal(e)
      setSibuk(false)
    }
  }
  return (
    <Konfirmasi
      label="Reset data demo"
      judul="Reset data demo?"
      tablet={tablet}
      onTutup={onTutup}
      aksi={
        <Tombol varian="batal" disabled={!siap || sibuk} ikon={<Ikon nama="hapus" ukuran={20} />} className={tablet ? 'h-16 text-lg' : 'h-15 flex-1 text-[17px]'} onClick={jalan}>
          {siap ? 'Reset sekarang' : 'Ketik RESET dulu'}
        </Tombol>
      }
    >
      <p className={tablet ? 'text-[17px] leading-6 text-teks-kedua' : 'text-base leading-[22px] text-teks-kedua'}>
        Semua transaksi, antrian, kas, dan kartu stamp di perangkat ini dihapus, lalu diganti data contoh. Menu, harga, dan akun tidak berubah. Unduh cadangan dulu bila datanya masih dipakai.
      </p>
      <input
        aria-label="Ketik RESET untuk melanjutkan"
        placeholder="Ketik RESET"
        autoCapitalize="characters"
        autoComplete="off"
        value={ketik}
        onChange={(e) => setKetik(e.target.value)}
        className="h-14 w-full rounded-tombol border-[1.5px] border-tepi bg-white px-3.5 text-lg font-semibold tracking-wide"
      />
    </Konfirmasi>
  )
}

/** Kembalikan menu, harga, bahan, kanal, dan aturan ke bawaan: ketik RESET. Foto unggahan ikut dihapus. */
export function DialogMenuBawaan({ tablet, onTutup }: { tablet: boolean; onTutup: () => void }) {
  const toast = useUi((s) => s.tampilkanToast)
  const [ketik, setKetik] = useState('')
  const [sibuk, setSibuk] = useState(false)
  const siap = ketik.trim().toUpperCase() === 'RESET'
  const jalan = async () => {
    setSibuk(true)
    try {
      await kembalikanKatalogBawaan()
      toast('Menu dan aturan kembali ke bawaan.')
      onTutup()
    } catch (e) {
      toastGagal(e)
      setSibuk(false)
    }
  }
  return (
    <Konfirmasi
      label="Kembalikan menu bawaan"
      judul="Kembalikan menu bawaan?"
      tablet={tablet}
      onTutup={onTutup}
      aksi={
        <Tombol varian="batal" disabled={!siap || sibuk} ikon={<Ikon nama="hapus" ukuran={20} />} className={tablet ? 'h-16 text-lg' : 'h-15 flex-1 text-[17px]'} onClick={jalan}>
          {siap ? 'Kembalikan sekarang' : 'Ketik RESET dulu'}
        </Tombol>
      }
    >
      <p className={tablet ? 'text-[17px] leading-6 text-teks-kedua' : 'text-base leading-[22px] text-teks-kedua'}>
        Semua menu, harga, bahan, topping, kanal, dan aturan usaha kembali seperti contoh awal. Foto unggahan dihapus. Transaksi dan akun tidak berubah.
      </p>
      <input
        aria-label="Ketik RESET untuk mengembalikan menu bawaan"
        placeholder="Ketik RESET"
        autoCapitalize="characters"
        autoComplete="off"
        value={ketik}
        onChange={(e) => setKetik(e.target.value)}
        className="h-14 w-full rounded-tombol border-[1.5px] border-tepi bg-white px-3.5 text-lg font-semibold tracking-wide"
      />
    </Konfirmasi>
  )
}
