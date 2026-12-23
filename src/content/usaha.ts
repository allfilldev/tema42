/** Data usaha contoh Braga Juice (fiktif). Sumber: PRD 7.1. */
export const usaha = {
  nama: 'Braga Juice',
  alamat: 'Jl. Contoh No. 8, Semarang',
  kasir: ['Wulan', 'Pemilik'],
  pin: '1234',
  modal: { bawaan: 200_000, pilihan: [100_000, 200_000, 300_000] },
  uangCepat: [10_000, 20_000, 50_000, 100_000],
  pecahan: [100_000, 50_000, 20_000, 10_000, 5_000, 2_000, 1_000],
  koin: 1_000,
  kanal: [
    { id: 'ambil', nama: 'Ambil', persen: 0 },
    { id: 'ojolA', nama: 'Ojol A', persen: 20, hargaKhusus: {} },
    { id: 'ojolB', nama: 'Ojol B', persen: 20, hargaKhusus: {} },
  ],
  bulatkan: 500,
  stamp: { target: 9 },
  batasTungguMenit: 10,
  kunciOtomatisMenit: 10,
  ingatkanCadanganHari: 7,
  chipKas: ['Es batu', 'Galon', 'Buah dadakan', 'Tambah receh'],
  alasanBatal: ['Salah input', 'Pembeli batal', 'Bahan habis', 'Tercatat dua kali', 'Lainnya'],
} as const

export type Usaha = typeof usaha
export type KanalId = (typeof usaha.kanal)[number]['id']
export type Kanal = { id: KanalId; nama: string; persen: number; hargaKhusus?: Partial<Record<string, number>> }
export const daftarKanal: readonly Kanal[] = usaha.kanal
