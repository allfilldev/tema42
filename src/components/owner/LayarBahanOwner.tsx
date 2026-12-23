'use client'
import { useState } from 'react'
import { idDariNama, type Pemakaian } from '@/lib/aksi'
import { katalog, type Bahan } from '@/lib/katalog'
import { useTablet } from '@/lib/hooks'
import { cx } from '@/lib/cx'
import { FotoBahan } from '@/components/Foto'
import { GelasIlustrasi } from '@/components/GelasIlustrasi'
import { Sakelar } from '@/components/ui/Sakelar'
import { Tombol } from '@/components/ui/Tombol'
import { BarisDaftar, Bidang, DaftarDetail, INPUT, salinKatalog, simpan, TombolHapus, TombolUrut, tukar, UnggahFoto, usePemakaian, usePilihanUrl } from './bagian'

/** Menu dan topping yang memakai bahan (aktif maupun nonaktif). */
function pemakai(id: string) {
  const k = katalog()
  return { menu: k.menu.filter((m) => m.bahan.includes(id)), topping: k.topping.filter((t) => t.bahan === id), racik: k.racik.buah.some((b) => b.id === id) }
}

/** Bahan: nama, warna cairan, foto, aktif (Milestone 3). Dipakai di Bahan habis, Racik sendiri, dan warna gelas. */
export function LayarBahanOwner() {
  const tablet = useTablet()
  const pakai = usePemakaian()
  const [pilihId, setPilih] = usePilihanUrl('bahan')
  if (tablet === null || !pakai) return null
  const k = katalog()
  const pilih = pilihId === 'baru' ? 'baru' : k.bahan.find((b) => b.id === pilihId)

  const urut = async (i: number, arah: -1 | 1) => {
    const baru = salinKatalog()
    baru.bahan = tukar(baru.bahan, i, i + arah)
    await simpan(baru, 'Urutan bahan diubah.')
  }

  const daftar = k.bahan.map((b, i) => {
    const p = pemakai(b.id)
    return (
      <BarisDaftar
        key={b.id}
        aktif={pilih !== 'baru' && pilih?.id === b.id}
        nonaktif={!b.aktif}
        onPilih={() => setPilih(b.id)}
        kanan={<TombolUrut nama={b.nama} onNaik={i > 0 ? () => urut(i, -1) : undefined} onTurun={i < k.bahan.length - 1 ? () => urut(i, 1) : undefined} />}
      >
        <FotoBahan id={b.id} ukuran={40} />
        <span className="min-w-0 flex-1 leading-5 font-bold">
          <span className="block truncate">{b.nama}</span>
          <span className="block text-[15px] leading-[18px] font-medium text-teks-kedua">{p.menu.length ? `${p.menu.length} menu` : 'Belum dipakai menu'}</span>
        </span>
        <span className={cx('w-20 text-right font-bold', b.aktif ? 'text-siap' : 'text-teks-kedua')}>{b.aktif ? 'Aktif' : 'Nonaktif'}</span>
      </BarisDaftar>
    )
  })

  const detail =
    pilih === 'baru' ? (
      <FormBahan key="baru" pakai={pakai} onSelesai={setPilih} />
    ) : pilih ? (
      <FormBahan key={pilih.id} bahan={pilih} pakai={pakai} onSelesai={setPilih} />
    ) : null

  return (
    <DaftarDetail
      tablet={tablet}
      judul="Bahan"
      aksi={
        <Tombol varian="utama" onClick={() => setPilih('baru')}>
          Tambah bahan
        </Tombol>
      }
      daftar={daftar}
      catatan="Urutan bahan dipakai di dialog Bahan habis. Bahan yang masih dipakai menu aktif tidak bisa dinonaktifkan."
      detail={detail}
      labelDetail="Detail bahan"
      onTutupDetail={() => setPilih(null)}
    />
  )
}

function FormBahan({ bahan, pakai, onSelesai }: { bahan?: Bahan; pakai: Pemakaian; onSelesai: (id: string | null) => void }) {
  const [nama, setNama] = useState(bahan?.nama ?? '')
  const [warna, setWarna] = useState(bahan?.warna ?? '#8DBF3C')
  const [foto, setFoto] = useState<{ foto?: string; fotoId?: string }>({ foto: bahan?.foto, fotoId: bahan?.fotoId })
  const [aktif, setAktif] = useState(bahan?.aktif ?? true)
  const [sibuk, setSibuk] = useState(false)
  const p = bahan ? pemakai(bahan.id) : { menu: [], topping: [], racik: false }
  const menuAktif = p.menu.filter((m) => m.aktif)
  const bolehHapus = !!bahan && !pakai.bahan.has(bahan.id) && !p.menu.length && !p.topping.length && !p.racik
  const draf = { warna, ...foto }

  const jalan = async () => {
    setSibuk(true)
    const baru = salinKatalog()
    const id = bahan?.id ?? idDariNama(nama, baru.bahan.map((b) => b.id))
    const isi: Bahan = { id, nama: nama.trim(), warna, ...(foto.foto ? { foto: foto.foto } : {}), ...(foto.fotoId ? { fotoId: foto.fotoId } : {}), aktif }
    if (bahan) baru.bahan = baru.bahan.map((b) => (b.id === id ? isi : b))
    else baru.bahan.push(isi)
    const ok = await simpan(baru, `Bahan ${isi.nama} disimpan.`)
    setSibuk(false)
    if (ok) onSelesai(id)
  }

  const hapus = async () => {
    if (!bahan) return
    const baru = salinKatalog()
    baru.bahan = baru.bahan.filter((b) => b.id !== bahan.id)
    if (await simpan(baru, `Bahan ${bahan.nama} dihapus.`)) onSelesai(null)
  }

  return (
    <>
      <h2 className="text-[26px] leading-8 font-extrabold">{bahan ? bahan.nama : 'Bahan baru'}</h2>
      <Bidang label="Nama">
        <input aria-label="Nama bahan" maxLength={40} value={nama} onChange={(e) => setNama(e.target.value)} placeholder="Misalnya Kiwi" className={INPUT} />
      </Bidang>
      <Bidang label="Warna cairan" catatan="Dipakai gelas ilustrasi di keranjang, antrian, dan layar pembeli.">
        <div className="flex items-center gap-3">
          <input aria-label="Warna cairan" type="color" value={warna} onChange={(e) => setWarna(e.target.value)} className="h-14 w-20 shrink-0 cursor-pointer rounded-tombol border-[1.5px] border-tepi bg-white p-1" />
          <span className="font-mono text-lg uppercase">{warna}</span>
          <GelasIlustrasi warna={{ c1: warna, c2: warna, c3: warna, i1: true, i2: true, topping: false }} lebar={44} className="ml-auto" />
        </div>
      </Bidang>
      <Bidang label="Foto" catatan="Tanpa foto, bahan ditampilkan sebagai lingkaran warna.">
        <UnggahFoto pratinjau={<FotoBahan id={bahan?.id ?? 'baru'} bahan={draf} ukuran={64} />} ada={!!(foto.foto || foto.fotoId)} onUnggah={(fotoId) => setFoto({ fotoId })} onHapus={() => setFoto({})} />
      </Bidang>
      <div className="flex min-h-15 items-center justify-between gap-4 border-y border-garis text-lg">
        <span>Aktif</span>
        <Sakelar label="Bahan aktif" nyala={aktif} onUbah={setAktif} />
      </div>
      {!aktif && menuAktif.length > 0 && (
        <p role="status" className="text-base leading-[22px] font-bold text-batal">
          Masih dipakai menu aktif: {menuAktif.map((m) => m.nama).join(', ')}. Nonaktifkan menunya dulu.
        </p>
      )}
      {bahan && p.menu.length > 0 && <p className="text-[15px] leading-5 text-teks-kedua">Dipakai di {p.menu.map((m) => m.nama).join(', ')}.</p>}
      <Tombol varian="utama" disabled={sibuk || !nama.trim()} className="h-16 shrink-0 text-xl font-extrabold" onClick={jalan}>
        {!nama.trim() ? 'Isi nama dulu' : bahan ? 'Simpan' : 'Tambah bahan'}
      </Tombol>
      {bolehHapus && <TombolHapus label={`Hapus ${bahan.nama}`} onHapus={hapus} />}
    </>
  )
}
