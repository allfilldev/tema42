'use client'
import { useState } from 'react'
import { usaha } from '@/content/usaha'
import { teks } from '@/content/teks'
import { batalkan, lewatBawaan, type LewatBatal } from '@/lib/aksi'
import { nominalBatal } from '@/lib/laporan'
import { nomor as fmtNomor, rp } from '@/lib/format'
import { cx } from '@/lib/cx'
import { toastGagal, useUi } from '@/store/ui'
import { Ikon } from '@/components/Ikon'
import { Dialog } from '@/components/ui/Dialog'
import { Sheet } from '@/components/ui/Sheet'
import { Tombol } from '@/components/ui/Tombol'
import type { Transaksi } from '@/lib/tipe'

const ON = 'border-tinta bg-tinta text-white'
const OFF = 'border-tepi bg-white text-tinta'

const LEWAT: { id: LewatBatal; nama: string }[] = [
  { id: 'laci', nama: 'Tunai dari laci' },
  { id: 'transfer', nama: 'Transfer' },
  { id: 'belum', nama: 'Belum' },
]

/** Batalkan transaksi (PRD 5.13, canvas Tuang-Batalkan dan Tuang-HP-Batalkan). */
export function DialogBatal({ t, alasanAwal, tablet, onTutup }: { t: Transaksi; alasanAwal?: string; tablet: boolean; onTutup: () => void }) {
  const toast = useUi((s) => s.tampilkanToast)
  const [alasan, setAlasan] = useState<string | undefined>(alasanAwal)
  const [catatan, setCatatan] = useState('')
  const [lewat, setLewat] = useState<LewatBatal>(lewatBawaan(t))
  const [sibuk, setSibuk] = useState(false)
  const nominal = nominalBatal(t)
  const aplikasi = t.bayar.metode === 'aplikasi'
  const siap = !!alasan && (alasan !== 'Lainnya' || !!catatan.trim())
  const ket = aplikasi ? teks.ojolPengembalian : { laci: `${rp(nominal)} keluar dari laci.`, transfer: 'Laci tidak berubah.', belum: 'Uangnya masih dihitung ada di laci.' }[lewat]

  const jadi = async () => {
    if (!alasan) return
    setSibuk(true)
    try {
      await batalkan({ trxId: t.id, alasan, catatan: alasan === 'Lainnya' ? catatan : undefined, lewat })
      toast(`${fmtNomor(t.nomor)} dibatalkan.`)
      onTutup()
    } catch (e) {
      toastGagal(e)
      setSibuk(false)
    }
  }

  const pilih = cx('rounded-tombol border-[1.5px] px-1.5 font-bold', tablet ? 'h-14 text-[17px]' : 'h-13 min-w-0 text-[17px]')
  const isi = (
    <>
      <div>
        <h2 className={tablet ? 'text-[30px] leading-9 font-extrabold' : 'text-[26px] leading-8 font-extrabold'}>Batalkan {fmtNomor(t.nomor)}?</h2>
        <p className={cx('text-teks-kedua', tablet ? 'text-[17px] leading-6' : 'text-base leading-[22px]')}>
          Tetap tercatat di riwayat, tidak dihitung sebagai penjualan. Stamp-nya ditarik.
        </p>
      </div>
      <div className="flex flex-col gap-2">
        <div className="text-[17px] font-bold">Alasannya</div>
        <div role="group" aria-label="Alasan" className={cx('grid gap-2', tablet ? 'grid-cols-3' : 'grid-cols-2')}>
          {usaha.alasanBatal.map((a) => (
            <button key={a} type="button" aria-pressed={alasan === a} onClick={() => setAlasan(a)} className={cx(pilih, alasan === a ? ON : OFF)}>
              {a}
            </button>
          ))}
        </div>
        {alasan === 'Lainnya' && (
          <input
            aria-label="Alasan lain"
            placeholder="Tulis alasannya"
            maxLength={60}
            value={catatan}
            onChange={(e) => setCatatan(e.target.value)}
            className="h-13 w-full rounded-tombol border-[1.5px] border-tepi bg-white px-3.5 text-lg font-semibold"
          />
        )}
      </div>
      <div className="flex flex-col gap-2">
        {!aplikasi && (
          <>
            <div className="text-[17px] font-bold">Uangnya dikembalikan lewat</div>
            <div role="group" aria-label="Pengembalian" className={cx('grid grid-cols-3', tablet ? 'gap-2' : 'gap-1.5')}>
              {LEWAT.map((o) => (
                <button key={o.id} type="button" aria-pressed={lewat === o.id} onClick={() => setLewat(o.id)} className={cx(pilih, !tablet && 'text-base', lewat === o.id ? ON : OFF)}>
                  {o.nama}
                </button>
              ))}
            </div>
          </>
        )}
        <p className="text-base leading-[22px] text-teks-kedua">{ket}</p>
      </div>
      <div className={cx('flex gap-2.5', tablet ? 'justify-between' : '')}>
        <Tombol className={tablet ? 'h-16 text-lg' : 'h-15 text-[17px]'} onClick={onTutup}>
          Tidak jadi
        </Tombol>
        {siap ? (
          <Tombol varian="batal" disabled={sibuk} ikon={<Ikon nama="tutup" ukuran={tablet ? 20 : 22} />} className={tablet ? 'h-16 text-lg' : 'h-15 flex-1 text-[17px]'} onClick={jadi}>
            Batalkan {rp(nominal)}
          </Tombol>
        ) : (
          <Tombol disabled className={tablet ? 'h-16 text-lg' : 'h-15 flex-1 text-[17px]'}>
            {alasan === 'Lainnya' ? 'Tulis alasannya dulu' : 'Pilih alasan dulu'}
          </Tombol>
        )}
      </div>
    </>
  )
  return tablet ? (
    <Dialog label="Batalkan transaksi" onTutup={onTutup} className="w-[620px]">
      {isi}
    </Dialog>
  ) : (
    <Sheet label="Batalkan transaksi" onTutup={onTutup} className="gap-4 pt-5">
      {isi}
    </Sheet>
  )
}
