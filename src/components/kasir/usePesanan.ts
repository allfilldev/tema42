'use client'
import { namaBahan } from '@/lib/katalog'
import type { BahanId } from '@/lib/tipe'
import { useShallow } from 'zustand/react/shallow'
import { dibayar, harga, kanalById, total as hitungTotal } from '@/lib/harga'
import { judulGelas, ringkasKustom } from '@/lib/gelas'
import { masalahGelas, stop } from '@/lib/bahan'
import { rp } from '@/lib/format'
import { useBahanHabis } from '@/lib/hooks'
import { useKeranjang, namaGelas } from '@/store/keranjang'
import { useUi } from '@/store/ui'
import type { GelasDraf } from '@/lib/tipe'

export interface InfoGelas {
  g: GelasDraf
  i: number
  judul: string
  kustom: string
  harga: number
  dibayar: number
  habis?: BahanId
  /** "Mangga habis" atau "Menu tidak dijual lagi": menahan Bayar */
  masalah?: string
}

/** Nilai turunan keranjang dan aksi dengan toast, dipakai tablet dan HP. */
export function usePesanan() {
  const k = useKeranjang(
    useShallow((s) => ({ gelas: s.gelas, aktif: s.aktif, nama: s.nama, kanalId: s.kanal, nomorAplikasi: s.nomorAplikasi, stamp: s.stamp })),
  )
  const aksi = useKeranjang.getState()
  const toast = useUi((s) => s.tampilkanToast)
  const habis = useBahanHabis()
  const kanal = kanalById(k.kanalId)

  const info: InfoGelas[] = k.gelas.map((g, i) => ({
    g,
    i,
    judul: judulGelas(g),
    kustom: ringkasKustom(g),
    harga: harga(g, kanal),
    dibayar: dibayar(g, kanal),
    habis: stop(g, habis)[0],
    masalah: masalahGelas(g, habis),
  }))
  const aktif = info[k.aktif]
  const total = hitungTotal(k.gelas, kanal)
  const blok = info.some((x) => x.masalah)
  const ojol = k.kanalId !== 'ambil'
  const perluNomor = ojol && !k.nomorAplikasi.trim()

  const hapus = () => {
    const u = aksi.hapus()
    if (!u) return
    toast(`${namaGelas(u.gelas)} dihapus.`, { label: 'Urungkan', jalankan: () => useKeranjang.getState().urung(u) })
  }

  const setKanal = (id: typeof k.kanalId) => {
    if (id === k.kanalId) return
    const { lama, baru } = aksi.setKanal(id)
    if (k.gelas.length && lama !== baru) toast(`Harga ${kanalById(id).nama} dipakai. ${rp(lama)} menjadi ${rp(baru)}.`)
  }

  /** Teks tombol Bayar saat nonaktif, atau null bila bisa bayar. */
  const alasanTakBisa = !k.gelas.length ? 'Bayar' : blok ? 'Ganti gelas yang habis' : perluNomor ? 'Isi nomor aplikasi' : null

  const teksHabis = (b: BahanId | undefined) => (b ? `${namaBahan(b)} habis` : '')

  return { ...k, iAktif: k.aktif, kanal, info, aktif, total, blok, ojol, habis, alasanTakBisa, hapus, setKanal, teksHabis, aksi }
}
