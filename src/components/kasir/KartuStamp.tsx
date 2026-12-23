'use client'
import { usaha } from '@/lib/katalog'
import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { teks } from '@/content/teks'
import { cariKartu, hapusKartu } from '@/lib/aksi'
import { adalahTambahan, dasar } from '@/lib/harga'
import { hpValid } from '@/lib/stamp'
import { angka } from '@/lib/format'
import { cx } from '@/lib/cx'
import { useKeranjang } from '@/store/keranjang'
import { toastGagal, useUi } from '@/store/ui'
import { Ikon } from '@/components/Ikon'
import { Dialog } from '@/components/ui/Dialog'
import { Sheet } from '@/components/ui/Sheet'
import { Keypad } from '@/components/ui/Keypad'
import { Tombol } from '@/components/ui/Tombol'
import { usePesanan } from './usePesanan'


/**
 * Kartu stamp (PRD 5.6, canvas Tuang-Stamp, Tuang-HP-Stamp, Tuang-HP-Stamp-Baru).
 * Saldo baru ditulis saat pembayaran selesai; di sini hanya memilih kartu dan gelas gratis.
 */
export function KartuStamp({ tablet, onTutup }: { tablet: boolean; onTutup: () => void }) {
  const p = usePesanan()
  const k = useKeranjang.getState()
  const toast = useUi((s) => s.tampilkanToast)
  const [hp, setHp] = useState(p.stamp?.hp ?? '')
  const [namaBaru, setNamaBaru] = useState('')
  const [baru, setBaru] = useState<{ nama: string } | null>(p.stamp?.baru ? { nama: p.stamp.nama } : null)
  const [gratis, setGratis] = useState<string | undefined>(p.gelas.find((g) => g.gratis)?.id)
  const [yakinHapus, setYakinHapus] = useState(false)
  const valid = hpValid(hp)
  const kartu = useLiveQuery(async () => (valid ? ((await cariKartu(hp)) ?? null) : null), [hp, valid])
  const ada = kartu ? { nama: kartu.nama, saldo: kartu.saldo } : baru ? { nama: baru.nama, saldo: 0 } : null
  const belumTerdaftar = valid && kartu === null && !baru
  const TARGET = usaha().stamp.target
  const bolehGratis = !!ada && ada.saldo >= TARGET
  // Yang bisa digratiskan dan yang mendapat stamp: gelas bukan Tambahan.
  const pilihan = p.info.filter((x) => !adalahTambahan(x.g))
  const masuk = pilihan.filter((x) => x.g.id !== gratis).length

  const ketik = (t: string) => {
    if (ada && !baru && kartu) return
    setBaru(null)
    setGratis(undefined)
    setHp((v) => (t === 'Hapus' ? v.slice(0, -1) : (v + t).slice(0, 13)))
  }
  const gantiNomor = () => {
    setHp('')
    setBaru(null)
    setNamaBaru('')
    setGratis(undefined)
    setYakinHapus(false)
  }
  const simpan = () => {
    if (ada) {
      k.setStamp({ hp, nama: ada.nama, saldo: ada.saldo, baru: !!baru })
      // Nama pesanan kosong: pakai nama pemilik kartu.
      if (!p.nama.trim()) k.setNama(ada.nama)
      k.setGratis(bolehGratis ? gratis : undefined)
    } else k.setStamp(undefined)
    onTutup()
  }
  const hapus = async () => {
    try {
      await hapusKartu(hp)
      if (p.stamp?.hp === hp) k.setStamp(undefined)
      toast('Kartu stamp dihapus.')
      gantiNomor()
    } catch (e) {
      toastGagal(e)
    }
  }

  const kolomHp = (
    <div className="flex gap-2">
      <div aria-label="Nomor HP pembeli" aria-live="polite" className={cx('flex min-w-0 flex-1 items-center rounded-tombol border-[1.5px] border-tepi px-4 font-bold', tablet ? 'h-16 text-[26px]' : 'h-14 text-[22px]', !hp && 'font-semibold text-teks-kedua')}>
        {hp || 'Nomor HP'}
      </div>
      {ada && (
        <Tombol className={tablet ? 'h-16' : 'h-14 shrink-0 px-3.5'} onClick={gantiNomor}>
          Ganti nomor
        </Tombol>
      )}
    </div>
  )

  const keypad = !ada && (
    <Keypad tinggi={tablet ? 'h-17' : 'h-14'} className={cx(tablet ? 'gap-2 [&>button]:text-2xl' : 'gap-1.5 [&>button]:text-xl')} onTekan={ketik} />
  )

  const isiKartu = ada ? (
    <>
      <div className="flex items-baseline justify-between">
        <div className={tablet ? 'text-[26px] font-extrabold' : 'text-[22px] leading-7 font-extrabold'}>{ada.nama}</div>
        <div className={tablet ? 'text-xl font-bold' : 'text-lg font-extrabold'}>{ada.saldo} stamp</div>
      </div>
      <div aria-hidden="true" className="grid grid-cols-10 items-center gap-1.5">
        {Array.from({ length: TARGET }, (_, i) => (
          <span key={i} className={cx('h-9 rounded-[4px_4px_9px_9px]', i < ada.saldo ? 'bg-tinta' : 'bg-bawaan')} />
        ))}
        <span className={cx('flex h-9 items-center justify-center rounded-[4px_4px_9px_9px] text-sm font-extrabold', bolehGratis ? 'bg-es' : 'bg-white text-teks-kedua shadow-[inset_0_0_0_1.5px_var(--color-tepi)]')}>1</span>
      </div>
      <div className="text-lg leading-6 font-bold">{bolehGratis ? 'Satu gelas gratis. Pilih gelasnya.' : `${masuk} stamp masuk setelah pesanan ini dibayar.`}</div>
      {bolehGratis && (
        <div role="group" aria-label="Gelas gratis" className="flex min-h-0 flex-col gap-2 overflow-y-auto">
          {pilihan.map((x) => {
            const on = gratis === x.g.id
            return (
              <button
                key={x.g.id}
                type="button"
                aria-pressed={on}
                onClick={() => setGratis(on ? undefined : x.g.id)}
                className={cx('flex min-h-14 shrink-0 items-center justify-between gap-2.5 rounded-tombol px-4 text-left text-lg leading-[22px] font-bold', on ? 'border-2 border-tinta bg-permukaan' : 'border-[1.5px] border-tepi bg-white')}
              >
                <span>{x.judul}</span>
                <span className="text-base font-medium whitespace-nowrap">hemat {angka(dasar(x.g))}</span>
              </button>
            )
          })}
          <p className="text-[15px] leading-5 text-teks-kedua">{teks.stampBayar}</p>
        </div>
      )}
      {kartu && !yakinHapus && (
        <Tombol varian="teks" className="h-12 self-start text-batal" onClick={() => setYakinHapus(true)}>
          Hapus kartu ini
        </Tombol>
      )}
      {kartu && yakinHapus && (
        <div role="alert" className="flex flex-col gap-2 rounded-tombol border-[1.5px] border-batal p-3">
          <p className="text-base leading-[22px]">Hapus kartu {kartu.nama}? Nomor HP dan nama di transaksi lama ikut dikosongkan.</p>
          <div className="flex gap-2">
            <Tombol className="flex-1" onClick={() => setYakinHapus(false)}>
              Tidak jadi
            </Tombol>
            <Tombol varian="batal" className="flex-1" ikon={<Ikon nama="hapus" />} onClick={hapus}>
              Hapus kartu
            </Tombol>
          </div>
        </div>
      )}
    </>
  ) : belumTerdaftar ? (
    <div className="flex flex-col gap-3">
      <div>
        <div className="text-[19px] leading-[25px] font-extrabold">Nomor ini belum punya kartu.</div>
        <div className="text-[15px] leading-5 text-teks-kedua">Isi nama untuk membuat kartunya.</div>
      </div>
      <input
        aria-label="Nama pemilik kartu"
        placeholder="Nama pembeli"
        maxLength={24}
        value={namaBaru}
        onChange={(e) => setNamaBaru(e.target.value)}
        className="h-14 w-full min-w-0 rounded-tombol border-[1.5px] border-tepi bg-white px-3.5 text-lg font-semibold"
      />
      <Tombol varian="utama" disabled={!namaBaru.trim()} className="h-15 text-xl" onClick={() => setBaru({ nama: namaBaru.trim() })}>
        {namaBaru.trim() ? `Buat kartu ${namaBaru.trim().split(' ')[0]}` : 'Isi nama dulu'}
      </Tombol>
    </div>
  ) : (
    <div className="flex flex-col gap-1.5">
      <div className={tablet ? 'text-2xl font-extrabold' : 'text-[19px] leading-[25px] font-extrabold'}>{`Beli ${usaha().stamp.target}, gratis 1.`}</div>
      <div className="text-[17px] leading-6 text-teks-kedua">{hp && !valid ? 'Nomor HP 10 sampai 13 digit, diawali 08.' : 'Ketik nomor HP pembeli untuk melihat atau membuat kartunya.'}</div>
    </div>
  )

  const tombolSimpan = (
    <Tombol varian="utama" className={tablet ? 'h-16 w-full text-xl' : 'h-15 w-full text-xl font-extrabold'} disabled={belumTerdaftar} onClick={simpan}>
      {ada ? 'Simpan' : p.stamp ? 'Lepas kartu' : 'Tutup'}
    </Tombol>
  )

  if (tablet)
    return (
      <Dialog label="Kartu stamp" onTutup={onTutup} className="grid h-[600px] w-[900px] grid-cols-[320px_minmax(0,1fr)] gap-9">
        <div className="flex flex-col gap-3.5">
          <h2 className="text-[28px] leading-[34px] font-extrabold">Kartu stamp</h2>
          {kolomHp}
          {keypad}
          <p className="mt-auto text-[15px] leading-5 text-teks-kedua">{teks.stampLokal}</p>
        </div>
        <div className="flex min-h-0 min-w-0 flex-col gap-4">
          <div className="flex min-h-0 flex-1 flex-col justify-center gap-4">{isiKartu}</div>
          {tombolSimpan}
        </div>
      </Dialog>
    )
  return (
    <Sheet label="Kartu stamp" onTutup={onTutup} tinggi="max-h-[92%]">
      <div className="flex shrink-0 items-center justify-between">
        <h2 className="text-2xl leading-[30px] font-extrabold">Kartu stamp</h2>
        <button type="button" aria-label="Tutup" onClick={onTutup} className="flex size-12 items-center justify-center bg-transparent p-0">
          <Ikon nama="tutup" ukuran={22} />
        </button>
      </div>
      {kolomHp}
      {!ada && !belumTerdaftar && isiKartu}
      {belumTerdaftar && isiKartu}
      {keypad}
      {ada && isiKartu}
      <p className="shrink-0 text-[15px] leading-5 text-teks-kedua">{teks.stampLokal}</p>
      <div className="sticky -bottom-4 -mx-4 -mb-4 flex shrink-0 flex-col gap-2 bg-white px-4 pt-2.5 pb-4">{tombolSimpan}</div>
    </Sheet>
  )
}

