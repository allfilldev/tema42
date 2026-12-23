'use client'
import { useState } from 'react'
import { idDariNama, type Pemakaian } from '@/lib/aksi'
import { katalog, KATEGORI_TAMBAHAN, namaPanjang, type Kategori, type Menu } from '@/lib/katalog'
import { useTablet } from '@/lib/hooks'
import { angka } from '@/lib/format'
import { cx } from '@/lib/cx'
import { useUi } from '@/store/ui'
import { FotoBahan, FotoMenu } from '@/components/Foto'
import { Dialog } from '@/components/ui/Dialog'
import { Sheet } from '@/components/ui/Sheet'
import { Sakelar } from '@/components/ui/Sakelar'
import { Tombol } from '@/components/ui/Tombol'
import { UbinMenu } from '@/components/kasir/UbinMenu'
import { DialogMenuBawaan } from '@/components/info/DialogData'
import { BarisDaftar, Bidang, DaftarDetail, INPUT, PILIH_OFF, PILIH_ON, salinKatalog, simpan, TombolHapus, TombolHarga, TombolUrut, tukar, UnggahFoto, usePemakaian, usePilihanUrl } from './bagian'

/** Menu dan kategori (Milestone 3). Perubahan tersimpan saat Simpan ditekan. */
export function LayarMenuOwner() {
  const tablet = useTablet()
  const pakai = usePemakaian()
  const [pilihId, setPilih] = usePilihanUrl('menu')
  const [katId, setKat] = usePilihanUrl('kategori')
  const [dialogKategori, setDialogKategori] = useState(false)
  const [dialogBawaan, setDialogBawaan] = useState(false)
  if (tablet === null || !pakai) return null

  const k = katalog()
  const kat = k.kategori.find((x) => x.id === katId) ?? k.kategori[0]
  const menu = k.menu.filter((m) => m.kategori === kat.id)
  const pilih = pilihId === 'baru' ? 'baru' : k.menu.find((m) => m.slug === pilihId)

  const urut = async (slug: string, arah: -1 | 1) => {
    const baru = salinKatalog()
    const i = baru.menu.findIndex((m) => m.slug === slug)
    const sekategori = baru.menu.map((m, j) => [m, j] as const).filter(([m]) => m.kategori === kat.id).map(([, j]) => j)
    const posisi = sekategori.indexOf(i)
    const j = sekategori[posisi + arah]
    if (j === undefined) return
    baru.menu = tukar(baru.menu, i, j)
    await simpan(baru, `Urutan ${baru.menu[j].nama} diubah.`)
  }

  const tabKategori = (
    <div className="flex items-center gap-2">
      <div role="group" aria-label="Kategori" className="tanpa-scrollbar flex min-w-0 flex-1 gap-1.5 overflow-x-auto">
        {k.kategori.map((x) => (
          <button
            key={x.id}
            type="button"
            aria-pressed={x.id === kat.id}
            onClick={() => setKat(x.id)}
            className={cx('h-12 shrink-0 rounded-tombol border-[1.5px] px-4 text-base font-bold whitespace-nowrap', x.id === kat.id ? PILIH_ON : PILIH_OFF)}
          >
            {x.nama}
            {!x.aktif && <span className="font-medium"> (nonaktif)</span>}
          </button>
        ))}
      </div>
      <Tombol onClick={() => setDialogKategori(true)}>Kategori</Tombol>
    </div>
  )

  const daftar = menu.length ? (
    menu.map((m, i) => (
      <BarisDaftar
        key={m.slug}
        aktif={pilih !== 'baru' && pilih?.slug === m.slug}
        nonaktif={!m.aktif}
        onPilih={() => setPilih(m.slug)}
        kanan={<TombolUrut nama={m.nama} onNaik={i > 0 ? () => urut(m.slug, -1) : undefined} onTurun={i < menu.length - 1 ? () => urut(m.slug, 1) : undefined} />}
      >
        <FotoMenu menu={m} ukuran={44} />
        <span className="min-w-0 flex-1 leading-5 font-bold">
          <span className="block truncate">{m.nama}</span>
          <span className="block text-[15px] leading-[18px] font-medium text-teks-kedua">{angka(m.harga)}</span>
        </span>
        <span className={cx('w-20 text-right font-bold', m.aktif ? 'text-siap' : 'text-teks-kedua')}>{m.aktif ? 'Dijual' : 'Nonaktif'}</span>
      </BarisDaftar>
    ))
  ) : (
    <p className="py-4 text-[17px] text-teks-kedua">Belum ada menu di kategori ini.</p>
  )

  const detail =
    pilih === 'baru' ? (
      <FormMenu key={`baru-${kat.id}`} kategoriAwal={kat.id} pakai={pakai} onSelesai={(s) => setPilih(s)} />
    ) : pilih ? (
      <FormMenu key={pilih.slug} menu={pilih} kategoriAwal={kat.id} pakai={pakai} onSelesai={(s) => setPilih(s)} />
    ) : null

  return (
    <>
      <DaftarDetail
        tablet={tablet}
        judul="Menu"
        aksi={
          <>
            <Tombol onClick={() => setDialogBawaan(true)}>Menu bawaan</Tombol>
            <Tombol varian="utama" onClick={() => setPilih('baru')}>
              Tambah menu
            </Tombol>
          </>
        }
        atas={tabKategori}
        daftar={daftar}
        catatan="Menu yang sudah pernah dijual tidak bisa dihapus, hanya dinonaktifkan. Transaksi lama tetap memakai nama dan harga saat dijual."
        detail={detail}
        labelDetail="Detail menu"
        onTutupDetail={() => setPilih(null)}
      />
      {dialogKategori && <DialogKategori tablet={tablet} onTutup={() => setDialogKategori(false)} />}
      {dialogBawaan && <DialogMenuBawaan tablet={tablet} onTutup={() => setDialogBawaan(false)} />}
    </>
  )
}

function FormMenu({ menu, kategoriAwal, pakai, onSelesai }: { menu?: Menu; kategoriAwal: string; pakai: Pemakaian; onSelesai: (slug: string | null) => void }) {
  const k = katalog()
  const [nama, setNama] = useState(menu?.nama ?? '')
  const [kategori, setKategori] = useState(menu?.kategori ?? kategoriAwal)
  const [harga, setHarga] = useState(menu?.harga ?? 0)
  const [bahan, setBahan] = useState<string[]>(menu?.bahan ?? [])
  const [foto, setFoto] = useState<{ foto?: string; fotoId?: string }>({ foto: menu?.foto, fotoId: menu?.fotoId })
  const [aktif, setAktif] = useState(menu?.aktif ?? true)
  const [sibuk, setSibuk] = useState(false)
  const tambahan = kategori === KATEGORI_TAMBAHAN
  const draf: Menu = { slug: menu?.slug ?? 'pratinjau', nama: nama.trim() || 'Menu baru', kategori, harga, bahan: tambahan ? [] : bahan, ...foto, aktif }
  const pilihanBahan = k.bahan.filter((b) => b.aktif || bahan.includes(b.id))
  const bolehHapus = !!menu && !pakai.menu.has(menu.slug)

  const kurang = !nama.trim() ? 'Isi nama dulu' : harga <= 0 ? 'Isi harga dulu' : !tambahan && !bahan.length ? 'Pilih bahan dulu' : null

  const jalan = async () => {
    setSibuk(true)
    const baru = salinKatalog()
    const slug = menu?.slug ?? idDariNama(`${k.kategori.find((x) => x.id === kategori)?.awalan ?? ''} ${nama}`, baru.menu.map((m) => m.slug))
    const isi: Menu = { slug, nama: nama.trim(), kategori, harga, bahan: tambahan ? [] : bahan, ...(foto.foto ? { foto: foto.foto } : {}), ...(foto.fotoId ? { fotoId: foto.fotoId } : {}), aktif }
    if (menu) baru.menu = baru.menu.map((m) => (m.slug === slug ? isi : m))
    else baru.menu.push(isi)
    const ok = await simpan(baru, `Menu ${isi.nama} disimpan.`)
    setSibuk(false)
    if (ok) onSelesai(slug)
  }

  const hapus = async () => {
    if (!menu) return
    const baru = salinKatalog()
    baru.menu = baru.menu.filter((m) => m.slug !== menu.slug)
    if (await simpan(baru, `Menu ${menu.nama} dihapus.`)) onSelesai(null)
  }

  return (
    <>
      <h2 className="text-[26px] leading-8 font-extrabold">{menu ? namaPanjang(menu) : 'Menu baru'}</h2>
      <div className="flex items-end gap-3">
        <div inert aria-hidden="true" className="flex h-24 w-[150px] shrink-0 [&>button]:w-full">
          <UbinMenu menu={draf} harga={harga} onPilih={() => undefined} />
        </div>
        <p className="text-[15px] leading-5 text-teks-kedua">Pratinjau ubin di layar kasir.</p>
      </div>
      <Bidang label="Nama">
        <input aria-label="Nama menu" maxLength={40} value={nama} onChange={(e) => setNama(e.target.value)} placeholder="Misalnya Kiwi" className={INPUT} />
      </Bidang>
      <Bidang label="Kategori" catatan={tambahan ? 'Tambahan tidak punya pilihan gula, es, topping, dan tidak mendapat stiker.' : undefined}>
        <div role="group" aria-label="Kategori menu" className="grid grid-cols-2 gap-1.5">
          {k.kategori.map((x) => (
            <button key={x.id} type="button" aria-pressed={kategori === x.id} onClick={() => setKategori(x.id)} className={cx('h-12 rounded-tombol border-[1.5px] px-2 text-base font-bold', kategori === x.id ? PILIH_ON : PILIH_OFF)}>
              {x.nama}
            </button>
          ))}
        </div>
      </Bidang>
      <Bidang label="Harga Reguler" catatan={`Ukuran Besar menambah ${angka(k.ukuranBesar)}. Harga ojol dihitung dari persen kanal.`}>
        <TombolHarga label="Harga Reguler" nilai={harga} onUbah={setHarga} />
      </Bidang>
      {!tambahan && (
        <Bidang label="Bahan" catatan="Dipakai untuk Bahan habis dan warna gelas.">
          <div role="group" aria-label="Bahan menu" className="grid grid-cols-2 gap-1.5">
            {pilihanBahan.map((b) => {
              const on = bahan.includes(b.id)
              return (
                <button
                  key={b.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setBahan((x) => (on ? x.filter((y) => y !== b.id) : [...x, b.id]))}
                  className={cx('flex h-12 min-w-0 items-center gap-1.5 rounded-tombol border-[1.5px] px-2 text-base font-semibold', on ? PILIH_ON : PILIH_OFF)}
                >
                  <FotoBahan id={b.id} ukuran={30} />
                  <span className="truncate">{b.nama}</span>
                </button>
              )
            })}
          </div>
        </Bidang>
      )}
      <Bidang label="Foto">
        <UnggahFoto
          pratinjau={<FotoMenu menu={draf} ukuran={64} />}
          ada={!!(foto.foto || foto.fotoId)}
          onUnggah={(fotoId) => setFoto({ fotoId })}
          onHapus={() => setFoto({})}
        />
      </Bidang>
      <div className="flex min-h-15 items-center justify-between gap-4 border-y border-garis text-lg">
        <span>Dijual</span>
        <Sakelar label="Menu dijual" nyala={aktif} onUbah={setAktif} />
      </div>
      <Tombol varian="utama" disabled={sibuk || !!kurang} className="h-16 shrink-0 text-xl font-extrabold" onClick={jalan}>
        {kurang ?? (menu ? 'Simpan' : 'Tambah menu')}
      </Tombol>
      {bolehHapus && <TombolHapus label={`Hapus ${menu.nama}`} onHapus={hapus} />}
    </>
  )
}

/** Kelola kategori: nama, awalan nama panjang, urutan, aktif. Tambahan tetap ada. */
function DialogKategori({ tablet, onTutup }: { tablet: boolean; onTutup: () => void }) {
  const toast = useUi((s) => s.tampilkanToast)
  const [daftar, setDaftar] = useState<Kategori[]>(() => structuredClone(katalog().kategori))
  const [sibuk, setSibuk] = useState(false)
  const k = katalog()
  const ubah = (i: number, x: Partial<Kategori>) => setDaftar((d) => d.map((y, j) => (j === i ? { ...y, ...x } : y)))
  const dipakai = (id: string) => k.menu.some((m) => m.kategori === id)

  const jalan = async () => {
    if (daftar.some((x) => !x.nama.trim())) return toast('Isi nama semua kategori.')
    setSibuk(true)
    const baru = salinKatalog()
    baru.kategori = daftar.map((x) => ({ ...x, nama: x.nama.trim(), ...(x.awalan?.trim() ? { awalan: x.awalan.trim() } : { awalan: undefined }) }))
    if (await simpan(baru, 'Kategori disimpan.')) onTutup()
    else setSibuk(false)
  }

  const isi = (
    <>
      <div className="flex min-h-0 flex-col gap-2 overflow-y-auto">
        {daftar.map((x, i) => (
          <div key={x.id} className="flex flex-wrap items-center gap-2 border-b border-garis pb-2">
            <input aria-label={`Nama kategori ${i + 1}`} maxLength={40} value={x.nama} onChange={(e) => ubah(i, { nama: e.target.value })} className={cx(INPUT, 'h-12 flex-[2_1_160px]')} />
            <input aria-label={`Awalan nama menu ${x.nama}`} maxLength={16} placeholder="Awalan" value={x.awalan ?? ''} onChange={(e) => ubah(i, { awalan: e.target.value })} className={cx(INPUT, 'h-12 flex-[1_1_90px]')} />
            <Sakelar label={`Kategori ${x.nama} aktif`} nyala={x.aktif} onUbah={(v) => ubah(i, { aktif: v })} />
            <TombolUrut nama={x.nama} onNaik={i > 0 ? () => setDaftar((d) => tukar(d, i, i - 1)) : undefined} onTurun={i < daftar.length - 1 ? () => setDaftar((d) => tukar(d, i, i + 1)) : undefined} />
            {x.id !== KATEGORI_TAMBAHAN && !dipakai(x.id) && (
              <Tombol varian="teks" className="px-2! text-batal" onClick={() => setDaftar((d) => d.filter((_, j) => j !== i))}>
                Hapus
              </Tombol>
            )}
          </div>
        ))}
      </div>
      <p className="text-[15px] leading-5 text-teks-kedua">Awalan dipakai untuk nama panjang di keranjang, stiker, dan struk, misalnya awalan &quot;Jus&quot; membuat &quot;Jus Mangga&quot;. Kategori yang masih punya menu tidak bisa dihapus.</p>
      <div className="flex shrink-0 gap-2.5">
        <Tombol onClick={() => setDaftar((d) => [...d, { id: idDariNama('kategori baru', d.map((y) => y.id)), nama: '', aktif: true }])}>Tambah kategori</Tombol>
        <Tombol varian="utama" disabled={sibuk} className="flex-1 font-extrabold" onClick={jalan}>
          Simpan kategori
        </Tombol>
      </div>
    </>
  )
  return tablet ? (
    <Dialog judul="Kategori" onTutup={onTutup} className="max-h-[90dvh] w-[720px]">
      {isi}
    </Dialog>
  ) : (
    <Sheet label="Kategori" onTutup={onTutup} tinggi="max-h-[92%]">
      <h2 className="text-2xl font-extrabold">Kategori</h2>
      {isi}
    </Sheet>
  )
}

