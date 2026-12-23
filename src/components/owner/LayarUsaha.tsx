'use client'
import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { idDariNama } from '@/lib/aksi'
import { db } from '@/lib/db'
import { daftarMenu, KANAL_AMBIL, katalog, namaPanjang, type AturanUsaha, type Kanal } from '@/lib/katalog'
import { naik } from '@/lib/harga'
import { useTablet } from '@/lib/hooks'
import { angka } from '@/lib/format'
import { cx } from '@/lib/cx'
import { Dialog } from '@/components/ui/Dialog'
import { Sheet } from '@/components/ui/Sheet'
import { Sakelar } from '@/components/ui/Sakelar'
import { Segmen } from '@/components/ui/Segmen'
import { Tombol } from '@/components/ui/Tombol'
import { KepalaHP } from '@/components/kasir/NavHP'
import { Bidang, INPUT, salinKatalog, simpan, TombolHarga } from './bagian'

const LAINNYA = 'Lainnya'
const BULAT = ['100', '500', '1000'].map((x) => ({ id: x, nama: angka(Number(x)) }))

/** Input angka bulat dengan satuan, misalnya "20 %" atau "10 menit". */
function InputAngka({ label, nilai, onUbah, satuan, min, maks }: { label: string; nilai: number; onUbah: (n: number) => void; satuan: string; min: number; maks: number }) {
  return (
    <span className="flex min-w-0 items-center gap-2">
      <input
        aria-label={label}
        type="number"
        inputMode="numeric"
        min={min}
        max={maks}
        value={Number.isFinite(nilai) ? nilai : ''}
        onChange={(e) => onUbah(Math.trunc(Number(e.target.value)))}
        className={cx(INPUT, 'h-12 w-24! text-center')}
      />
      <span className="text-[17px] text-teks-kedua">{satuan}</span>
    </span>
  )
}

/** Daftar teks yang bisa ditambah dan dihapus (chip kas, alasan batal). */
function DaftarTeks({ label, nilai, onUbah, maks, tetap }: { label: string; nilai: string[]; onUbah: (x: string[]) => void; maks: number; tetap?: string }) {
  return (
    <div className="flex flex-col gap-2">
      {nilai.map((x, i) => (
        <div key={i} className="flex items-center gap-2">
          <input aria-label={`${label} ${i + 1}`} maxLength={40} value={x} onChange={(e) => onUbah(nilai.map((y, j) => (j === i ? e.target.value : y)))} className={cx(INPUT, 'h-12 flex-1')} />
          <Tombol varian="teks" className="px-2! text-batal" onClick={() => onUbah(nilai.filter((_, j) => j !== i))}>
            Hapus
          </Tombol>
        </div>
      ))}
      {tetap && <div className="flex h-12 items-center rounded-tombol bg-permukaan px-3.5 text-lg font-semibold text-teks-kedua">{tetap} (selalu ada)</div>}
      {nilai.length < maks && (
        <Tombol className="self-start" onClick={() => onUbah([...nilai, ''])}>
          Tambah
        </Tombol>
      )}
    </div>
  )
}

/** Usaha, kanal, dan aturan (Milestone 4). Disimpan sekaligus. */
export function LayarUsaha() {
  const tablet = useTablet()
  const kanalDipakai = useLiveQuery(async () => new Set((await db().transaksi.toArray()).map((t) => t.kanal)), [])
  if (tablet === null || !kanalDipakai) return null
  return <FormUsaha tablet={tablet} kanalDipakai={kanalDipakai} />
}

function FormUsaha({ tablet, kanalDipakai }: { tablet: boolean; kanalDipakai: Set<string> }) {
  const k = katalog()
  const [u, setU] = useState<AturanUsaha>(() => structuredClone(k.usaha))
  const [kanal, setKanal] = useState<Kanal[]>(() => structuredClone(k.kanal))
  const [baru, setBaru] = useState<Set<string>>(() => new Set())
  const [alasan, setAlasan] = useState(() => k.usaha.alasanBatal.filter((x) => x !== LAINNYA))
  const [khusus, setKhusus] = useState<number | null>(null)
  const [sibuk, setSibuk] = useState(false)
  const ubah = (x: Partial<AturanUsaha>) => setU((v) => ({ ...v, ...x }))
  const ubahKanal = (i: number, x: Partial<Kanal>) => setKanal((d) => d.map((y, j) => (j === i ? { ...y, ...x } : y)))

  const kosong = !u.nama.trim() || kanal.some((x) => !x.nama.trim()) || u.chipKas.some((x) => !x.trim()) || alasan.some((x) => !x.trim())

  const jalan = async () => {
    if (kosong) return
    setSibuk(true)
    const k2 = salinKatalog()
    const ids = kanal.filter((x) => !baru.has(x.id)).map((x) => x.id)
    k2.kanal = kanal.map((x) => {
      const nama = x.nama.trim()
      if (!baru.has(x.id)) return { ...x, nama }
      const id = idDariNama(nama, ids)
      ids.push(id)
      return { ...x, id, nama }
    })
    k2.usaha = { ...u, nama: u.nama.trim(), alamat: u.alamat.trim(), chipKas: u.chipKas.map((x) => x.trim()), alasanBatal: [...alasan.map((x) => x.trim()), LAINNYA] }
    await simpan(k2, 'Usaha dan aturan disimpan.')
    setSibuk(false)
  }

  const bagianUsaha = (
    <section className="flex flex-col gap-3">
      <h2 className="text-[21px] leading-[27px] font-extrabold">Usaha</h2>
      <Bidang label="Nama usaha" catatan="Tampil di Login, nav, struk, dan layar pembeli.">
        <input aria-label="Nama usaha" maxLength={40} value={u.nama} onChange={(e) => ubah({ nama: e.target.value })} className={INPUT} />
      </Bidang>
      <Bidang label="Alamat di struk">
        <input aria-label="Alamat di struk" maxLength={80} value={u.alamat} onChange={(e) => ubah({ alamat: e.target.value })} className={INPUT} />
      </Bidang>
    </section>
  )

  const bagianKanal = (
    <section className="flex flex-col gap-2">
      <h2 className="text-[21px] leading-[27px] font-extrabold">Kanal</h2>
      <p className="text-[15px] leading-5 text-teks-kedua">Persen menaikkan harga per gelas lalu dibulatkan. Kanal yang pernah dipakai tidak bisa dihapus, hanya dimatikan.</p>
      {kanal.map((x, i) => {
        const ambil = x.id === KANAL_AMBIL
        const nKhusus = Object.values(x.hargaKhusus ?? {}).filter((v) => v !== undefined).length
        return (
          <div key={x.id} className={cx('flex flex-wrap items-center gap-2 border-b border-garis pb-2', !x.aktif && 'opacity-70')}>
            <input aria-label={`Nama kanal ${i + 1}`} maxLength={40} value={x.nama} onChange={(e) => ubahKanal(i, { nama: e.target.value })} className={cx(INPUT, 'h-12 flex-[2_1_120px]')} />
            {ambil ? (
              <span className="flex-[1_1_120px] text-[15px] text-teks-kedua">Harga menu apa adanya</span>
            ) : (
              <>
                <InputAngka label={`Persen kenaikan ${x.nama}`} nilai={x.persen} onUbah={(n) => ubahKanal(i, { persen: n })} satuan="%" min={0} maks={100} />
                <Tombol className="px-3" onClick={() => setKhusus(i)}>
                  Harga khusus{nKhusus ? ` (${nKhusus})` : ''}
                </Tombol>
                <Sakelar label={`Kanal ${x.nama} aktif`} nyala={x.aktif} onUbah={(v) => ubahKanal(i, { aktif: v })} />
                {(baru.has(x.id) || !kanalDipakai.has(x.id)) && (
                  <Tombol varian="teks" className="px-2! text-batal" onClick={() => setKanal((d) => d.filter((_, j) => j !== i))}>
                    Hapus
                  </Tombol>
                )}
              </>
            )}
          </div>
        )
      })}
      <Tombol
        className="self-start"
        onClick={() => {
          const id = idDariNama('kanal baru', kanal.map((x) => x.id))
          setBaru((s) => new Set(s).add(id))
          setKanal((d) => [...d, { id, nama: '', persen: 20, hargaKhusus: {}, aktif: true }])
        }}
      >
        Tambah kanal
      </Tombol>
    </section>
  )

  const bagianUang = (
    <section className="flex flex-col gap-3">
      <h2 className="text-[21px] leading-[27px] font-extrabold">Uang</h2>
      <Bidang label="Modal awal bawaan">
        <TombolHarga label="Modal awal bawaan" nilai={u.modal.bawaan} onUbah={(n) => ubah({ modal: { ...u.modal, bawaan: n } })} />
      </Bidang>
      <Bidang label="Pilihan modal di Buka shift">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {u.modal.pilihan.map((n, i) => (
            <TombolHarga key={i} label={`Pilihan modal ${i + 1}`} nilai={n} className="px-2 text-base" onUbah={(v) => ubah({ modal: { ...u.modal, pilihan: u.modal.pilihan.map((y, j) => (j === i ? v : y)) } })} />
          ))}
        </div>
      </Bidang>
      <Bidang label="Uang cepat di Bayar">
        <div className="grid grid-cols-1 gap-2 min-[400px]:grid-cols-2">
          {u.uangCepat.map((n, i) => (
            <TombolHarga key={i} label={`Uang cepat ${i + 1}`} nilai={n} className="px-2 text-base" onUbah={(v) => ubah({ uangCepat: u.uangCepat.map((y, j) => (j === i ? v : y)) })} />
          ))}
        </div>
      </Bidang>
      <Bidang label="Pembulatan harga" catatan="Harga ojol dibulatkan ke atas ke kelipatan ini. Semua harga menu juga harus kelipatannya.">
        <Segmen label="Pembulatan harga" pilihan={BULAT} nilai={String(u.bulatkan)} onPilih={(x) => ubah({ bulatkan: Number(x) })} />
      </Bidang>
    </section>
  )

  const bagianAturan = (
    <section className="flex flex-col gap-3">
      <h2 className="text-[21px] leading-[27px] font-extrabold">Aturan</h2>
      <Bidang label="Kartu stamp" catatan={`Beli ${u.stamp.target}, gratis 1.`}>
        <InputAngka label="Target stamp" nilai={u.stamp.target} onUbah={(n) => ubah({ stamp: { target: n } })} satuan="gelas" min={1} maks={20} />
      </Bidang>
      <Bidang label="Tanda lama menunggu di Antrian">
        <InputAngka label="Batas tunggu" nilai={u.batasTungguMenit} onUbah={(n) => ubah({ batasTungguMenit: n })} satuan="menit" min={1} maks={120} />
      </Bidang>
      <Bidang label="Kunci otomatis">
        <InputAngka label="Kunci otomatis" nilai={u.kunciOtomatisMenit} onUbah={(n) => ubah({ kunciOtomatisMenit: n })} satuan="menit" min={1} maks={120} />
      </Bidang>
      <Bidang label="Ingatkan cadangan setelah">
        <InputAngka label="Pengingat cadangan" nilai={u.ingatkanCadanganHari} onUbah={(n) => ubah({ ingatkanCadanganHari: n })} satuan="hari" min={1} maks={90} />
      </Bidang>
      <Bidang label="Keterangan cepat di Kas">
        <DaftarTeks label="Keterangan kas" nilai={u.chipKas} onUbah={(x) => ubah({ chipKas: x })} maks={8} />
      </Bidang>
      <Bidang label="Alasan batal">
        <DaftarTeks label="Alasan batal" nilai={alasan} onUbah={setAlasan} maks={7} tetap={LAINNYA} />
      </Bidang>
    </section>
  )

  const tombolSimpan = (
    <Tombol varian="utama" disabled={sibuk || kosong} className={cx('font-extrabold', tablet ? 'h-16 w-[320px] text-xl' : 'h-15 w-full text-xl')} onClick={jalan}>
      {kosong ? 'Isi semua nama dulu' : 'Simpan usaha'}
    </Tombol>
  )

  const dialog = khusus !== null && kanal[khusus] && (
    <DialogHargaKhusus
      tablet={tablet}
      kanal={kanal[khusus]}
      bulat={u.bulatkan}
      onSimpan={(h) => {
        ubahKanal(khusus, { hargaKhusus: h })
        setKhusus(null)
      }}
      onTutup={() => setKhusus(null)}
    />
  )

  if (tablet)
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <main className="grid min-h-0 flex-1 grid-cols-2 gap-9 overflow-y-auto px-7 pt-5 pb-6">
          <div className="flex flex-col gap-7">
            <h1 className="sr-only">Usaha dan aturan</h1>
            {bagianUsaha}
            {bagianKanal}
            {bagianUang}
          </div>
          {bagianAturan}
        </main>
        <div className="flex shrink-0 items-center justify-end gap-4 border-t border-garis px-7 py-3">
          <p className="text-[15px] leading-5 text-teks-kedua">Perubahan berlaku untuk pesanan berikutnya. Transaksi lama tidak berubah.</p>
          {tombolSimpan}
        </div>
        {dialog}
      </div>
    )
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <KepalaHP judul="Usaha" />
      <main className="flex min-h-0 flex-1 flex-col gap-7 overflow-y-auto px-4 pb-5">
        {bagianUsaha}
        {bagianKanal}
        {bagianUang}
        {bagianAturan}
      </main>
      <div className="shrink-0 border-t border-garis px-4 pt-2.5 pb-[calc(16px+env(safe-area-inset-bottom))]">{tombolSimpan}</div>
      {dialog}
    </div>
  )
}

/** Harga khusus per menu untuk satu kanal ojol: menggantikan harga menu + persen. */
function DialogHargaKhusus({ tablet, kanal, bulat, onSimpan, onTutup }: { tablet: boolean; kanal: Kanal; bulat: number; onSimpan: (h: Partial<Record<string, number>>) => void; onTutup: () => void }) {
  const [h, setH] = useState<Partial<Record<string, number>>>(() => ({ ...(kanal.hargaKhusus ?? {}) }))
  const isi = (
    <>
      <p className="text-[15px] leading-5 text-teks-kedua">
        Tanpa harga khusus, harga {kanal.nama} = harga menu naik {kanal.persen}%. Dengan harga khusus, persen hanya dikenakan pada ukuran dan topping.
      </p>
      <div className="flex min-h-0 flex-col overflow-y-auto">
        {daftarMenu().map((m) => {
          const ada = h[m.slug] !== undefined
          return (
            <div key={m.slug} className="flex min-h-15 items-center gap-3 border-b border-garis">
              <span className="min-w-0 flex-1 text-[17px] leading-5 font-bold">
                {namaPanjang(m)}
                <span className="block text-[15px] font-medium text-teks-kedua">Otomatis {angka(naik(m.harga, kanal.persen, bulat))}</span>
              </span>
              {ada && <TombolHarga label={`Harga khusus ${namaPanjang(m)}`} nilai={h[m.slug]!} className="w-36" onUbah={(n) => setH((x) => ({ ...x, [m.slug]: n }))} />}
              <Sakelar
                label={`Harga khusus ${namaPanjang(m)}`}
                nyala={ada}
                onUbah={(v) =>
                  setH((x) => {
                    const y = { ...x }
                    if (v) y[m.slug] = naik(m.harga, kanal.persen, bulat)
                    else delete y[m.slug]
                    return y
                  })
                }
              />
            </div>
          )
        })}
      </div>
      <div className="flex shrink-0 gap-2.5">
        <Tombol onClick={onTutup}>Tidak jadi</Tombol>
        <Tombol varian="utama" className="flex-1 font-extrabold" onClick={() => onSimpan(h)}>
          Pakai harga khusus
        </Tombol>
      </div>
    </>
  )
  return tablet ? (
    <Dialog judul={`Harga khusus ${kanal.nama}`} onTutup={onTutup} className="max-h-[90dvh] w-[640px]">
      {isi}
    </Dialog>
  ) : (
    <Sheet label={`Harga khusus ${kanal.nama}`} onTutup={onTutup} tinggi="max-h-[92%]">
      <h2 className="text-2xl font-extrabold">Harga khusus {kanal.nama}</h2>
      {isi}
    </Sheet>
  )
}
