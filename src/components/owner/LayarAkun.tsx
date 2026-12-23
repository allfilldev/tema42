'use client'
import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { db } from '@/lib/db'
import { gantiPin, tambahAkun, ubahAkun } from '@/lib/aksi'
import { useAkunMasuk, useTablet } from '@/lib/hooks'
import { cx } from '@/lib/cx'
import { toastGagal, useUi } from '@/store/ui'
import { Ikon } from '@/components/Ikon'
import { Sheet } from '@/components/ui/Sheet'
import { Sakelar } from '@/components/ui/Sakelar'
import { Segmen } from '@/components/ui/Segmen'
import { Tombol } from '@/components/ui/Tombol'
import { KepalaHP } from '@/components/kasir/NavHP'
import type { Akun, Role } from '@/lib/tipe'
import { DialogPin } from './DialogPin'

const ROLE: { id: Role; nama: string }[] = [
  { id: 'kasir', nama: 'Kasir' },
  { id: 'owner', nama: 'Owner' },
]
const namaRole = (r: Role) => (r === 'owner' ? 'Owner' : 'Kasir')
const INPUT = 'h-14 w-full min-w-0 rounded-tombol border-[1.5px] border-tepi bg-white px-3.5 text-lg font-semibold'

type Pilih = { jenis: 'baru' } | { jenis: 'akun'; id: string }

/** Kelola akun kasir dan owner (Milestone 1). Pola daftar dan detail sama dengan Riwayat. */
export function LayarAkun() {
  const tablet = useTablet()
  const saya = useAkunMasuk()
  const daftar = useLiveQuery(async () => (await db().akun.toArray()).sort((a, b) => Number(b.aktif) - Number(a.aktif) || a.dibuatPada - b.dibuatPada), [])
  const [pilih, setPilih] = useState<Pilih | null>(null)
  const [sheet, setSheet] = useState(false)
  if (tablet === null || !daftar || !saya || saya === 'memuat') return null

  const terpilih: Pilih | null = pilih ?? (tablet && daftar[0] ? { jenis: 'akun', id: daftar[0].id } : null)
  const akun = terpilih?.jenis === 'akun' ? daftar.find((a) => a.id === terpilih.id) : undefined
  const buka = (p: Pilih) => {
    setPilih(p)
    if (!tablet) setSheet(true)
  }
  const tutup = () => setSheet(false)

  const form =
    terpilih?.jenis === 'baru' ? (
      <FormAkun key="baru" tablet={tablet} oleh={saya} onSelesai={(a) => buka({ jenis: 'akun', id: a.id })} onTutup={tutup} />
    ) : akun ? (
      <FormAkun key={akun.id} akun={akun} tablet={tablet} oleh={saya} onSelesai={() => undefined} onTutup={tutup} />
    ) : null

  const tombolTambah = (
    <Tombol varian="utama" className={tablet ? '' : 'w-full'} onClick={() => buka({ jenis: 'baru' })}>
      Tambah akun
    </Tombol>
  )

  const list = (
    <div className={cx('border-garis', tablet ? 'border-t' : '')}>
      {daftar.map((a) => {
        const aktif = terpilih?.jenis === 'akun' && terpilih.id === a.id
        return (
          <button
            key={a.id}
            type="button"
            aria-current={aktif && tablet ? 'true' : undefined}
            onClick={() => buka({ jenis: 'akun', id: a.id })}
            className={cx('flex min-h-[62px] w-full items-center gap-3 border-b border-garis px-3 py-2 text-left text-[17px]', aktif && tablet ? 'bg-permukaan' : 'bg-transparent', !a.aktif && 'text-teks-kedua')}
          >
            <span className="min-w-0 flex-1 leading-5 font-bold">
              <span className="block truncate">{a.nama}</span>
              {a.id === saya.id && <span className="block text-[15px] leading-[18px] font-medium text-teks-kedua">Sedang dipakai</span>}
            </span>
            <span className="w-16">{namaRole(a.role)}</span>
            <span className={cx('w-20 text-right font-bold', a.aktif ? 'text-siap' : 'text-teks-kedua')}>{a.aktif ? 'Aktif' : 'Nonaktif'}</span>
          </button>
        )
      })}
    </div>
  )

  if (tablet)
    return (
      <div className="flex min-h-0 flex-1">
        <main className="flex min-w-0 flex-1 flex-col gap-3 overflow-y-auto px-5 pt-4 pb-5">
          <div className="flex items-center justify-between gap-3">
            <h1 className="text-[26px] leading-[34px] font-extrabold">Akun</h1>
            {tombolTambah}
          </div>
          {list}
          <p className="text-[15px] leading-5 text-teks-kedua">Kasir hanya membuka halaman operasional. Owner membuka semuanya, termasuk Laporan, data, dan panel owner. PIN hanya mengunci layar, bukan pengaman data.</p>
        </main>
        <aside aria-label="Detail akun" className="flex w-[340px] shrink-0 flex-col gap-4 overflow-y-auto border-l border-garis p-5 xl:w-[400px]">
          {form}
        </aside>
      </div>
    )

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <KepalaHP judul="Akun" />
      <main className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 pb-5">
        {tombolTambah}
        {list}
        <p className="text-[15px] leading-5 text-teks-kedua">Kasir hanya membuka halaman operasional. PIN hanya mengunci layar, bukan pengaman data.</p>
      </main>
      {sheet && form && (
        <Sheet label="Detail akun" onTutup={tutup} className="gap-4">
          {form}
        </Sheet>
      )}
    </div>
  )
}

/** Form akun baru atau akun yang ada. Akun baru wajib PIN; akun nonaktif yang diaktifkan lagi juga wajib PIN baru. */
function FormAkun({ akun, tablet, oleh, onSelesai, onTutup }: { akun?: Akun; tablet: boolean; oleh: Akun; onSelesai: (a: Akun) => void; onTutup: () => void }) {
  const toast = useUi((s) => s.tampilkanToast)
  const [nama, setNama] = useState(akun?.nama ?? '')
  const [role, setRole] = useState<Role>(akun?.role ?? 'kasir')
  const [aktif, setAktif] = useState(akun?.aktif ?? true)
  const [pin, setPin] = useState<string | null>(null)
  const [dialogPin, setDialogPin] = useState<'atur' | 'ganti' | null>(null)
  const [sibuk, setSibuk] = useState(false)
  const saya = akun?.id === oleh.id
  const butuhPin = !akun || (!akun.aktif && aktif)
  const berubah = !akun || nama.trim() !== akun.nama || role !== akun.role || aktif !== akun.aktif

  const simpan = async () => {
    setSibuk(true)
    try {
      if (!akun) {
        const a = await tambahAkun({ nama, role, pin: pin ?? '' })
        toast(`Akun ${a.nama} dibuat.`)
        onSelesai(a)
      } else {
        const a = await ubahAkun({ id: akun.id, olehId: oleh.id, nama, role, aktif, pin: butuhPin ? (pin ?? undefined) : undefined })
        toast(`Akun ${a.nama} disimpan.`)
        setPin(null)
        onSelesai(a)
      }
      if (!tablet) onTutup()
    } catch (e) {
      toastGagal(e)
    } finally {
      setSibuk(false)
    }
  }

  const ganti = async (p: string) => {
    if (!akun) return
    try {
      await gantiPin({ id: akun.id, pin: p })
      toast(`PIN ${akun.nama} diganti.`)
      setDialogPin(null)
    } catch (e) {
      toastGagal(e)
    }
  }

  const label = !nama.trim() ? 'Isi nama dulu' : butuhPin && !pin ? 'Atur PIN dulu' : akun ? 'Simpan' : 'Buat akun'

  return (
    <>
      <h2 className="text-[26px] leading-8 font-extrabold">{akun ? akun.nama : 'Akun baru'}</h2>
      <label className="flex flex-col gap-1.5">
        <span className="text-[17px] font-bold">Nama</span>
        <input aria-label="Nama akun" maxLength={24} value={nama} onChange={(e) => setNama(e.target.value)} placeholder="Nama kasir" className={INPUT} />
      </label>
      <div className="flex flex-col gap-1.5">
        <span className="text-[17px] font-bold">Role</span>
        <Segmen label="Role" pilihan={ROLE} nilai={role} onPilih={(r) => !saya && setRole(r)} tombolClassName={saya ? 'pointer-events-none opacity-60' : ''} />
        <p className="text-[15px] leading-5 text-teks-kedua">{role === 'owner' ? 'Membuka semua halaman, Laporan, data, dan panel owner.' : 'Pesanan, Antrian, Riwayat hari ini, Kas, Bahan habis, dan Tutup shift.'}</p>
      </div>
      {akun && (
        <div className="flex min-h-15 items-center justify-between gap-4 border-y border-garis text-lg">
          <span>Aktif{saya ? ' (akun yang sedang dipakai)' : ''}</span>
          <Sakelar label="Akun aktif" nyala={aktif} onUbah={(v) => !saya && setAktif(v)} />
        </div>
      )}
      {butuhPin ? (
        <div className="flex items-center justify-between gap-3">
          <span className="text-[17px]">{pin ? 'PIN sudah diatur.' : akun ? 'Akun diaktifkan lagi: atur PIN baru.' : 'Akun baru butuh PIN 4 angka.'}</span>
          <Tombol onClick={() => setDialogPin('atur')}>{pin ? 'Ubah PIN' : 'Atur PIN'}</Tombol>
        </div>
      ) : (
        akun && (
          <Tombol ikon={<Ikon nama="kunci" ukuran={20} />} className="self-start" onClick={() => setDialogPin('ganti')}>
            Ganti PIN
          </Tombol>
        )
      )}
      <div className="flex-1" />
      <Tombol varian="utama" disabled={sibuk || !nama.trim() || (butuhPin && !pin) || !berubah} className="h-16 text-xl font-extrabold" onClick={simpan}>
        {akun && !berubah ? 'Tidak ada perubahan' : label}
      </Tombol>
      {dialogPin && (
        <DialogPin
          judul={dialogPin === 'ganti' ? `PIN baru untuk ${akun?.nama}` : 'Atur PIN'}
          tablet={tablet}
          onTutup={() => setDialogPin(null)}
          onSimpan={(p) => {
            if (dialogPin === 'ganti') void ganti(p)
            else {
              setPin(p)
              setDialogPin(null)
            }
          }}
        />
      )}
    </>
  )
}
