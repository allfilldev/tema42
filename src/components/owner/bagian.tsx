'use client'
/** Bagian bersama editor owner (Milestone 3). Gaya sama dengan layar kasir: komponen ui/, pola daftar dan detail Riwayat. */
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useLiveQuery } from 'dexie-react-hooks'
import { useRef, useState, type ReactNode } from 'react'
import { bacaPemakaian, simpanKatalog, type Pemakaian } from '@/lib/aksi'
import { kecilkanFoto, simpanFoto } from '@/lib/foto'
import { katalog, type Katalog } from '@/lib/katalog'
import { rp } from '@/lib/format'
import { cx } from '@/lib/cx'
import { toastGagal, useUi } from '@/store/ui'
import { Ikon } from '@/components/Ikon'
import { Sheet } from '@/components/ui/Sheet'
import { Tombol } from '@/components/ui/Tombol'
import { DialogNominal } from '@/components/kasir/DialogNominal'
import { KepalaHP } from '@/components/kasir/NavHP'

export const INPUT = 'h-14 w-full min-w-0 rounded-tombol border-[1.5px] border-tepi bg-white px-3.5 text-lg font-semibold'
export const PILIH_ON = 'border-tinta bg-tinta text-white'
export const PILIH_OFF = 'border-tepi bg-white text-tinta'

/** Salinan katalog untuk diedit; ubah lalu simpan sekaligus. */
export const salinKatalog = (): Katalog => structuredClone(katalog())

/** Simpan katalog dengan toast. true bila berhasil. Setelah tersimpan, isi aplikasi dimuat ulang dengan katalog baru. */
export async function simpan(k: Katalog, pesan: string): Promise<boolean> {
  try {
    await simpanKatalog(k)
    useUi.getState().tampilkanToast(pesan)
    return true
  } catch (e) {
    toastGagal(e)
    return false
  }
}

/** Id yang pernah dipakai transaksi (tidak boleh dihapus). */
export function usePemakaian(): Pemakaian | undefined {
  return useLiveQuery(bacaPemakaian, [])
}

/** Pilihan yang sedang dibuka disimpan di URL (?id=), supaya tetap terbuka setelah katalog dimuat ulang. */
export function usePilihanUrl(kunci = 'id'): [string | null, (id: string | null) => void] {
  const cari = useSearchParams()
  const router = useRouter()
  const path = usePathname()
  const nilai = cari.get(kunci)
  const atur = (id: string | null) => {
    const q = new URLSearchParams(cari.toString())
    if (id) q.set(kunci, id)
    else q.delete(kunci)
    const s = q.toString()
    router.replace(s ? `${path}?${s}` : path, { scroll: false })
  }
  return [nilai, atur]
}

/** Label dan isi satu bidang form. */
export function Bidang({ label, catatan, children, className }: { label: string; catatan?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={cx('flex flex-col gap-1.5', className)}>
      <span className="text-[17px] font-bold">{label}</span>
      {children}
      {catatan && <p className="text-[15px] leading-5 text-teks-kedua">{catatan}</p>}
    </div>
  )
}

/** Tombol nominal: menampilkan Rp, membuka keypad yang sama dengan Bayar. */
export function TombolHarga({ label, nilai, onUbah, className }: { label: string; nilai: number; onUbah: (n: number) => void; className?: string }) {
  const [buka, setBuka] = useState(false)
  return (
    <>
      {/* Nama aksesibel diawali teks yang terlihat (WCAG 2.5.3), konteksnya menyusul untuk pembaca layar. */}
      <Tombol className={cx('justify-between text-lg', className)} onClick={() => setBuka(true)}>
        {rp(nilai)} <span className="text-[15px] font-semibold text-es-gelap">Ubah</span>
        <span className="sr-only">, {label}</span>
      </Tombol>
      {buka && (
        <DialogNominal
          judul={label}
          awal={nilai}
          onTutup={() => setBuka(false)}
          onSimpan={(n) => {
            onUbah(n)
            setBuka(false)
          }}
        />
      )}
    </>
  )
}

/** Unggah, ganti, atau hapus foto. Foto diperkecil ke 512 px dan disimpan di perangkat. */
export function UnggahFoto({ pratinjau, ada, onUnggah, onHapus }: { pratinjau: ReactNode; ada: boolean; onUnggah: (fotoId: string) => void; onHapus: () => void }) {
  const input = useRef<HTMLInputElement>(null)
  const [sibuk, setSibuk] = useState(false)
  const pilih = async (f: File | undefined) => {
    if (!f) return
    setSibuk(true)
    try {
      onUnggah(await simpanFoto(await kecilkanFoto(f)))
    } catch (e) {
      toastGagal(e)
    } finally {
      setSibuk(false)
    }
  }
  return (
    <div className="flex items-center gap-3">
      <div className="flex size-18 shrink-0 items-center justify-center rounded-ubin bg-permukaan">{pratinjau}</div>
      <div className="flex flex-wrap gap-2">
        <Tombol disabled={sibuk} onClick={() => input.current?.click()}>
          {sibuk ? 'Mengolah foto…' : ada ? 'Ganti foto' : 'Unggah foto'}
        </Tombol>
        {ada && (
          <Tombol varian="teks" className="px-2! text-batal" onClick={onHapus}>
            Hapus foto
          </Tombol>
        )}
      </div>
      <input
        ref={input}
        type="file"
        accept="image/*"
        aria-label="Pilih foto"
        className="hidden"
        tabIndex={-1}
        onChange={(e) => {
          void pilih(e.target.files?.[0])
          e.target.value = ''
        }}
      />
    </div>
  )
}

/** Hapus dua langkah: ketuk sekali untuk konfirmasi. */
export function TombolHapus({ label, onHapus }: { label: string; onHapus: () => void }) {
  const [yakin, setYakin] = useState(false)
  if (!yakin)
    return (
      <Tombol varian="batal" ikon={<Ikon nama="hapus" ukuran={20} />} onClick={() => setYakin(true)}>
        {label}
      </Tombol>
    )
  return (
    <div role="alert" className="flex flex-col gap-2 rounded-tombol border-[1.5px] border-batal p-3">
      <p className="text-base leading-[22px]">{label}? Tidak bisa dibatalkan.</p>
      <div className="flex gap-2">
        <Tombol className="flex-1" onClick={() => setYakin(false)}>
          Tidak jadi
        </Tombol>
        <Tombol varian="batal" className="flex-1" onClick={onHapus}>
          Ya, hapus
        </Tombol>
      </div>
    </div>
  )
}

/** Baris daftar editor: dipilih = latar permukaan, status tertulis (tidak hanya warna). */
export function BarisDaftar({ aktif, nonaktif, onPilih, children, kanan }: { aktif: boolean; nonaktif?: boolean; onPilih: () => void; children: ReactNode; kanan?: ReactNode }) {
  return (
    <div className={cx('flex min-h-[62px] items-center gap-2 border-b border-garis pr-2', aktif ? 'bg-permukaan' : 'bg-transparent')}>
      <button
        type="button"
        aria-current={aktif ? 'true' : undefined}
        onClick={onPilih}
        className={cx('flex min-h-[62px] min-w-0 flex-1 items-center gap-3 bg-transparent px-3 py-2 text-left text-[17px]', nonaktif && 'text-teks-kedua')}
      >
        {children}
      </button>
      {kanan}
    </div>
  )
}

/**
 * Kerangka daftar dan detail: tablet daftar kiri + panel kanan, HP daftar + sheet.
 * `detail` null = belum ada yang dipilih.
 */
export function DaftarDetail({
  tablet,
  judul,
  aksi,
  atas,
  daftar,
  catatan,
  detail,
  labelDetail,
  onTutupDetail,
}: {
  tablet: boolean
  judul: string
  aksi?: ReactNode
  atas?: ReactNode
  daftar: ReactNode
  catatan?: ReactNode
  detail: ReactNode | null
  labelDetail: string
  onTutupDetail: () => void
}) {
  if (tablet)
    return (
      <div className="flex min-h-0 flex-1">
        <main className="flex min-w-0 flex-1 flex-col gap-3 overflow-y-auto px-5 pt-4 pb-5">
          <div className="flex items-center justify-between gap-3">
            <h1 className="text-[26px] leading-[34px] font-extrabold">{judul}</h1>
            <div className="flex gap-2">{aksi}</div>
          </div>
          {atas}
          <div className="border-t border-garis">{daftar}</div>
          {catatan && <p className="text-[15px] leading-5 text-teks-kedua">{catatan}</p>}
        </main>
        <aside aria-label={labelDetail} className="flex w-[360px] shrink-0 flex-col gap-4 overflow-y-auto border-l border-garis p-5 xl:w-[420px]">
          {detail ?? <p className="text-[17px] text-teks-kedua">Pilih dari daftar, atau tambah yang baru.</p>}
        </aside>
      </div>
    )
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <KepalaHP judul={judul} />
      <main className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 pb-5">
        {aksi && <div className="grid grid-cols-1 gap-2 [&>*]:w-full">{aksi}</div>}
        {atas}
        <div className="border-t border-garis">{daftar}</div>
        {catatan && <p className="text-[15px] leading-5 text-teks-kedua">{catatan}</p>}
      </main>
      {detail && (
        <Sheet label={labelDetail} onTutup={onTutupDetail} tinggi="max-h-[92%]" className="gap-4">
          {detail}
        </Sheet>
      )}
    </div>
  )
}

/** Naik/turun urutan dalam daftar. */
export function TombolUrut({ nama, onNaik, onTurun }: { nama: string; onNaik?: () => void; onTurun?: () => void }) {
  return (
    <span className="flex shrink-0 gap-1">
      <button type="button" aria-label={`Naikkan ${nama}`} disabled={!onNaik} onClick={onNaik} className="flex size-12 items-center justify-center rounded-tombol border-[1.5px] border-tepi bg-white text-xl font-bold disabled:opacity-30">
        ↑
      </button>
      <button type="button" aria-label={`Turunkan ${nama}`} disabled={!onTurun} onClick={onTurun} className="flex size-12 items-center justify-center rounded-tombol border-[1.5px] border-tepi bg-white text-xl font-bold disabled:opacity-30">
        ↓
      </button>
    </span>
  )
}

/** Tukar dua elemen array (urutan menu dan kategori). */
export function tukar<T>(xs: readonly T[], i: number, j: number): T[] {
  const ys = [...xs]
  ;[ys[i], ys[j]] = [ys[j], ys[i]]
  return ys
}

