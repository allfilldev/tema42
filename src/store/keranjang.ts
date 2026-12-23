'use client'
/** Keranjang aktif (PRD 2.5: add, edit, tog, del, ganda, urung). Disalin ke meta.draft setiap berubah. */
import { create } from 'zustand'
import type { BahanId } from '@/content/menu'
import { daftarKanal } from '@/content/usaha'
import { adalahTambahan, kanalById, total } from '@/lib/harga'
import { gelasBaru, namaGelas } from '@/lib/gelas'
import { lepasToppingHabis, stop } from '@/lib/bahan'
import { uid } from '@/lib/id'
import type { Draft, StampKeranjang } from '@/lib/aksi/meta'
import type { GelasDraf, KanalId } from '@/lib/tipe'

export interface Urung {
  gelas: GelasDraf
  posisi: number
}

interface KeranjangState extends Draft {
  /** id transaksi untuk layar Bayar; dibuat saat Bayar dibuka */
  idBayar?: string
  /** true setelah draft tab ini dibaca dari meta.draft */
  siap: boolean
  tandaiSiap: () => void
  muat: (d: Draft | undefined) => void
  /**
   * Ketuk menu = satu gelas baru yang langsung aktif. Bila gelas aktif bahannya habis,
   * menunya diganti dan kustomnya tetap (PRD 5.7). Mengembalikan 'ganti' atau 'baru'.
   */
  tambah: (menu: string, habis: readonly BahanId[], buah?: BahanId[]) => 'baru' | 'ganti'
  ubah: (ubah: Partial<Pick<GelasDraf, 'besar' | 'gula' | 'es'>>) => void
  togel: (bidang: 'topping' | 'catatan', id: string) => void
  pilih: (i: number) => void
  /** Hapus gelas aktif; kembalikan data urung untuk toast. */
  hapus: () => Urung | undefined
  urung: (u: Urung) => void
  ganda: () => void
  setNama: (nama: string) => void
  /** Ganti kanal; kembalikan total lama dan baru untuk toast. Kanal ojol melepas stamp dan gratis. */
  setKanal: (k: KanalId) => { lama: number; baru: number }
  setNomorAplikasi: (v: string) => void
  setStamp: (s: StampKeranjang | undefined) => void
  /** Pilih satu gelas gratis (atau lepas dengan undefined). */
  setGratis: (id: string | undefined) => void
  /** Lepas topping yang bahannya habis dari semua gelas. */
  rapikanHabis: (habis: readonly BahanId[]) => void
  mulaiBayar: () => string
  kosongkan: () => void
}

const KOSONG: Draft = { gelas: [], aktif: 0, nama: '', kanal: 'ambil', nomorAplikasi: '' }

export const useKeranjang = create<KeranjangState>((set, get) => {
  const ubahAktif = (f: (g: GelasDraf) => GelasDraf) =>
    set((s) => ({ gelas: s.gelas.map((g, i) => (i === s.aktif ? f(g) : g)), idBayar: undefined }))

  return {
    ...KOSONG,
    siap: false,
    tandaiSiap: () => set({ siap: true }),
    muat: (d) => set({ ...KOSONG, ...(d ?? {}), idBayar: undefined }),

    tambah: (menu, habis, buah) => {
      const s = get()
      const a = s.gelas[s.aktif]
      if (a && stop(a, habis).length) {
        const baru: GelasDraf = {
          ...a,
          menu,
          buah: menu === 'racik' ? [...(buah ?? [])] : undefined,
          topping: lepasToppingHabis(a.topping, habis),
        }
        if (baru.buah === undefined) delete baru.buah
        // gelas gratis tetap gratis, kecuali menjadi Tambahan
        if (adalahTambahan(baru)) baru.gratis = false
        set({ gelas: s.gelas.map((g, i) => (i === s.aktif ? baru : g)), idBayar: undefined })
        return 'ganti'
      }
      set({ gelas: [...s.gelas, gelasBaru(uid('g-'), menu, buah)], aktif: s.gelas.length, idBayar: undefined })
      return 'baru'
    },

    ubah: (u) => ubahAktif((g) => ({ ...g, ...u })),
    togel: (bidang, id) => ubahAktif((g) => ({ ...g, [bidang]: g[bidang].includes(id) ? g[bidang].filter((x) => x !== id) : [...g[bidang], id] })),
    pilih: (i) => set((s) => ({ aktif: Math.max(0, Math.min(i, s.gelas.length - 1)) })),

    hapus: () => {
      const s = get()
      const g = s.gelas[s.aktif]
      if (!g) return undefined
      const gelas = s.gelas.filter((_, i) => i !== s.aktif)
      set({ gelas, aktif: Math.max(0, Math.min(s.aktif, gelas.length - 1)), idBayar: undefined })
      return { gelas: g, posisi: s.aktif }
    },

    urung: (u) =>
      set((s) => {
        const gelas = [...s.gelas]
        // gratis hanya satu: bila sudah ada gelas gratis lain, yang dikembalikan tidak gratis
        const g = u.gelas.gratis && gelas.some((x) => x.gratis) ? { ...u.gelas, gratis: false } : u.gelas
        gelas.splice(Math.min(u.posisi, gelas.length), 0, g)
        return { gelas, aktif: Math.min(u.posisi, gelas.length - 1), idBayar: undefined }
      }),

    ganda: () =>
      set((s) => {
        const a = s.gelas[s.aktif]
        if (!a) return s
        const salinan: GelasDraf = { ...structuredClone(a), id: uid('g-'), gratis: false }
        const gelas = [...s.gelas]
        gelas.splice(s.aktif + 1, 0, salinan)
        return { gelas, aktif: s.aktif + 1, idBayar: undefined }
      }),

    setNama: (nama) => set({ nama: nama.slice(0, 24) }),

    setKanal: (k) => {
      const s = get()
      const lama = total(s.gelas, kanalById(s.kanal))
      const ojol = k !== 'ambil'
      const gelas = ojol ? s.gelas.map((g) => (g.gratis ? { ...g, gratis: false } : g)) : s.gelas
      set({ kanal: k, gelas, ...(ojol ? { stamp: undefined } : { nomorAplikasi: '' }), idBayar: undefined })
      return { lama, baru: total(gelas, kanalById(k)) }
    },

    setNomorAplikasi: (v) => set({ nomorAplikasi: v.replace(/\s+/g, ' ').slice(0, 20), idBayar: undefined }),

    setStamp: (st) =>
      set((s) => ({ stamp: st, gelas: st ? s.gelas : s.gelas.map((g) => (g.gratis ? { ...g, gratis: false } : g)), idBayar: undefined })),

    setGratis: (id) =>
      set((s) => ({ gelas: s.gelas.map((g) => ({ ...g, gratis: id !== undefined && g.id === id && !adalahTambahan(g) })), idBayar: undefined })),

    rapikanHabis: (habis) =>
      set((s) => {
        let ubah = false
        const gelas = s.gelas.map((g) => {
          const t = lepasToppingHabis(g.topping, habis)
          if (t.length === g.topping.length) return g
          ubah = true
          return { ...g, topping: t }
        })
        return ubah ? { gelas } : s
      }),

    mulaiBayar: () => {
      const s = get()
      if (s.idBayar) return s.idBayar
      const id = uid('t-')
      set({ idBayar: id })
      return id
    },

    kosongkan: () => set({ ...KOSONG, stamp: undefined, idBayar: undefined }),
  }
})

/** Ambil Draft murni (untuk meta.draft). */
export const draftDari = (s: Draft): Draft => ({
  gelas: s.gelas,
  aktif: s.aktif,
  nama: s.nama,
  kanal: s.kanal,
  nomorAplikasi: s.nomorAplikasi,
  ...(s.stamp ? { stamp: s.stamp } : {}),
})

/** Nama kanal untuk toast "Harga Ojol A dipakai." */
export const namaKanal = (k: KanalId) => daftarKanal.find((x) => x.id === k)?.nama ?? k

export { namaGelas }
