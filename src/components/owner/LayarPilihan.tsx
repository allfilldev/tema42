'use client'
import { useState } from 'react'
import { idDariNama, type Pemakaian } from '@/lib/aksi'
import { katalog, type Catatan, type Racik, type Topping } from '@/lib/katalog'
import { useTablet } from '@/lib/hooks'
import { cx } from '@/lib/cx'
import { FotoBahan } from '@/components/Foto'
import { Sakelar } from '@/components/ui/Sakelar'
import { Segmen } from '@/components/ui/Segmen'
import { Tombol } from '@/components/ui/Tombol'
import { KepalaHP } from '@/components/kasir/NavHP'
import { Bidang, INPUT, salinKatalog, simpan, TombolHarga, usePemakaian } from './bagian'

const JUMLAH = ['1', '2', '3', '4', '5'].map((x) => ({ id: x, nama: x }))

/** Pilihan gelas: harga Besar, topping, catatan, dan aturan Racik sendiri (Milestone 3). Disimpan sekaligus. */
export function LayarPilihan() {
  const tablet = useTablet()
  const pakai = usePemakaian()
  if (tablet === null || !pakai) return null
  return <FormPilihan tablet={tablet} pakai={pakai} />
}

function FormPilihan({ tablet, pakai }: { tablet: boolean; pakai: Pemakaian }) {
  const k = katalog()
  const [besar, setBesar] = useState(k.ukuranBesar)
  const [topping, setTopping] = useState<Topping[]>(() => structuredClone(k.topping))
  const [catatan, setCatatan] = useState<Catatan[]>(() => structuredClone(k.catatan))
  const [racik, setRacik] = useState<Racik>(() => structuredClone(k.racik))
  // Baris baru mendapat id dari namanya saat disimpan.
  const [baru, setBaru] = useState<Set<string>>(() => new Set())
  const [sibuk, setSibuk] = useState(false)
  const bahanPilihan = k.bahan.filter((b) => b.aktif || racik.buah.some((x) => x.id === b.id))

  const ubahTopping = (i: number, x: Partial<Topping>) => setTopping((d) => d.map((y, j) => (j === i ? { ...y, ...x } : y)))
  const ubahCatatan = (i: number, x: Partial<Catatan>) => setCatatan((d) => d.map((y, j) => (j === i ? { ...y, ...x } : y)))
  const idSementara = (awalan: string, ada: readonly string[]) => {
    const id = idDariNama(`${awalan} baru`, ada)
    setBaru((s) => new Set(s).add(id))
    return id
  }

  const kosong = topping.some((t) => !t.nama.trim()) || catatan.some((c) => !c.nama.trim())

  const jalan = async () => {
    if (kosong) return
    setSibuk(true)
    const k2 = salinKatalog()
    const beriId = <T extends { id: string; nama: string }>(xs: T[]) => {
      const ids = xs.filter((x) => !baru.has(x.id)).map((x) => x.id)
      return xs.map((x) => {
        if (!baru.has(x.id)) return { ...x, nama: x.nama.trim() }
        const id = idDariNama(x.nama, ids)
        ids.push(id)
        return { ...x, id, nama: x.nama.trim() }
      })
    }
    k2.ukuranBesar = besar
    k2.topping = beriId(topping).map((t) => (t.bahan ? t : { id: t.id, nama: t.nama, harga: t.harga, aktif: t.aktif }))
    k2.catatan = beriId(catatan)
    k2.racik = racik
    await simpan(k2, 'Pilihan gelas disimpan.')
    setSibuk(false)
  }

  const hapusBoleh = (id: string, jenis: 'topping' | 'catatan') => baru.has(id) || !pakai[jenis].has(id)

  const bagianUkuran = (
    <section className="flex flex-col gap-3">
      <h2 className="text-[21px] leading-[27px] font-extrabold">Ukuran</h2>
      <Bidang label="Tambahan harga ukuran Besar" catatan="Ditambahkan ke harga Reguler semua menu kecuali Tambahan.">
        <TombolHarga label="Tambahan harga ukuran Besar" nilai={besar} onUbah={setBesar} />
      </Bidang>
    </section>
  )

  const bagianTopping = (
    <section className="flex flex-col gap-2">
      <h2 className="text-[21px] leading-[27px] font-extrabold">Topping</h2>
      <p className="text-[15px] leading-5 text-teks-kedua">Pilih bahan bila topping ikut tidak bisa dipilih saat bahan itu habis, misalnya Yogurt.</p>
      {topping.map((t, i) => (
        <div key={t.id} className={cx('flex flex-wrap items-center gap-2 border-b border-garis pb-2', !t.aktif && 'opacity-70')}>
          <input aria-label={`Nama topping ${i + 1}`} maxLength={40} value={t.nama} placeholder="Nama topping" onChange={(e) => ubahTopping(i, { nama: e.target.value })} className={cx(INPUT, 'h-12 flex-[2_1_140px]')} />
          <TombolHarga label={`Harga topping ${t.nama || 'baru'}`} nilai={t.harga} onUbah={(n) => ubahTopping(i, { harga: n })} className="flex-[1_1_130px]" />
          <select
            aria-label={`Bahan topping ${t.nama || 'baru'}`}
            value={t.bahan ?? ''}
            onChange={(e) => ubahTopping(i, { bahan: e.target.value || undefined })}
            className={cx(INPUT, 'h-12 flex-[1_1_140px] text-base')}
          >
            <option value="">Tanpa bahan</option>
            {k.bahan.filter((b) => b.aktif || b.id === t.bahan).map((b) => (
              <option key={b.id} value={b.id}>
                {b.nama}
              </option>
            ))}
          </select>
          <Sakelar label={`Topping ${t.nama || 'baru'} dijual`} nyala={t.aktif} onUbah={(v) => ubahTopping(i, { aktif: v })} />
          {hapusBoleh(t.id, 'topping') && (
            <Tombol varian="teks" className="px-2! text-batal" onClick={() => setTopping((d) => d.filter((_, j) => j !== i))}>
              Hapus
            </Tombol>
          )}
        </div>
      ))}
      <Tombol className="self-start" onClick={() => setTopping((d) => [...d, { id: idSementara('topping', d.map((x) => x.id)), nama: '', harga: 0, aktif: true }])}>
        Tambah topping
      </Tombol>
    </section>
  )

  const bagianCatatan = (
    <section className="flex flex-col gap-2">
      <h2 className="text-[21px] leading-[27px] font-extrabold">Catatan gelas</h2>
      {catatan.map((c, i) => (
        <div key={c.id} className="flex items-center gap-2 border-b border-garis pb-2">
          <input aria-label={`Catatan ${i + 1}`} maxLength={40} value={c.nama} placeholder="Misalnya Es dipisah" onChange={(e) => ubahCatatan(i, { nama: e.target.value })} className={cx(INPUT, 'h-12 flex-1')} />
          <Sakelar label={`Catatan ${c.nama || 'baru'} dipakai`} nyala={c.aktif} onUbah={(v) => ubahCatatan(i, { aktif: v })} />
          {hapusBoleh(c.id, 'catatan') && (
            <Tombol varian="teks" className="px-2! text-batal" onClick={() => setCatatan((d) => d.filter((_, j) => j !== i))}>
              Hapus
            </Tombol>
          )}
        </div>
      ))}
      <Tombol className="self-start" onClick={() => setCatatan((d) => [...d, { id: idSementara('catatan', d.map((x) => x.id)), nama: '', aktif: true }])}>
        Tambah catatan
      </Tombol>
    </section>
  )

  const bagianRacik = (
    <section className="flex flex-col gap-3">
      <h2 className="text-[21px] leading-[27px] font-extrabold">Racik sendiri</h2>
      <Bidang label="Harga dasar" catatan="Harga gelas racik = dasar + harga tiap buah yang dipilih.">
        <TombolHarga label="Harga dasar racik" nilai={racik.dasar} onUbah={(n) => setRacik((r) => ({ ...r, dasar: n }))} />
      </Bidang>
      <div className="grid grid-cols-2 gap-3">
        <Bidang label="Minimal buah">
          <Segmen label="Minimal buah" pilihan={JUMLAH} nilai={String(racik.min)} onPilih={(x) => setRacik((r) => ({ ...r, min: Number(x), maks: Math.max(r.maks, Number(x)) }))} tombolClassName="px-0" />
        </Bidang>
        <Bidang label="Maksimal buah">
          <Segmen label="Maksimal buah" pilihan={JUMLAH} nilai={String(racik.maks)} onPilih={(x) => setRacik((r) => ({ ...r, maks: Number(x), min: Math.min(r.min, Number(x)) }))} tombolClassName="px-0" />
        </Bidang>
      </div>
      <Bidang label="Buah yang bisa dipilih">
        <div className="flex flex-col">
          {bahanPilihan.map((b) => {
            const x = racik.buah.find((y) => y.id === b.id)
            return (
              <div key={b.id} className="flex min-h-15 items-center gap-3 border-b border-garis">
                <FotoBahan id={b.id} ukuran={36} />
                <span className={cx('min-w-0 flex-1 truncate text-[17px] font-bold', !x && 'text-teks-kedua')}>{b.nama}</span>
                {x && <TombolHarga label={`Harga ${b.nama} di racik`} nilai={x.harga} onUbah={(n) => setRacik((r) => ({ ...r, buah: r.buah.map((y) => (y.id === b.id ? { ...y, harga: n } : y)) }))} className="w-36" />}
                <Sakelar
                  label={`${b.nama} di racik sendiri`}
                  nyala={!!x}
                  onUbah={(v) => setRacik((r) => ({ ...r, buah: v ? [...r.buah, { id: b.id, harga: 5_000 }] : r.buah.filter((y) => y.id !== b.id) }))}
                />
              </div>
            )
          })}
        </div>
      </Bidang>
    </section>
  )

  const tombolSimpan = (
    <Tombol varian="utama" disabled={sibuk || kosong} className={cx('font-extrabold', tablet ? 'h-16 w-[320px] text-xl' : 'h-15 w-full text-xl')} onClick={jalan}>
      {kosong ? 'Isi semua nama dulu' : 'Simpan pilihan'}
    </Tombol>
  )

  if (tablet)
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <main className="grid min-h-0 flex-1 grid-cols-2 gap-9 overflow-y-auto px-7 pt-5 pb-6">
          <div className="flex flex-col gap-7">
            <h1 className="sr-only">Pilihan gelas</h1>
            {bagianUkuran}
            {bagianTopping}
            {bagianCatatan}
          </div>
          {bagianRacik}
        </main>
        <div className="flex shrink-0 items-center justify-end gap-4 border-t border-garis px-7 py-3">
          <p className="text-[15px] leading-5 text-teks-kedua">Topping dan catatan yang pernah dipakai tidak bisa dihapus, hanya dimatikan.</p>
          {tombolSimpan}
        </div>
      </div>
    )
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <KepalaHP judul="Pilihan" />
      <main className="flex min-h-0 flex-1 flex-col gap-7 overflow-y-auto px-4 pb-5">
        {bagianUkuran}
        {bagianTopping}
        {bagianCatatan}
        {bagianRacik}
      </main>
      <div className="shrink-0 border-t border-garis px-4 pt-2.5 pb-[calc(16px+env(safe-area-inset-bottom))]">{tombolSimpan}</div>
    </div>
  )
}
