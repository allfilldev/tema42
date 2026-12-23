import { gelasBaru, lengkapiGelas } from '@/lib/gelas'
import { kanalById, total } from '@/lib/harga'
import { bagianTunai } from '@/lib/bayar'
import type { BahanId, Gelas, GelasDraf, KanalId, MetodeBayar, Pengembalian, Transaksi } from '@/lib/tipe'

let n = 0
export const id = () => `uji-${++n}`

export function draf(menu: string, ubah: Partial<GelasDraf> = {}, buah?: BahanId[]): GelasDraf {
  return { ...gelasBaru(id(), menu, buah), ...ubah }
}

export function gelas(menu: string, ubah: Partial<GelasDraf> = {}, kanal: KanalId = 'ambil'): Gelas {
  return lengkapiGelas(draf(menu, ubah), kanalById(kanal))
}

export function transaksi(o: {
  gelas: Gelas[]
  metode?: MetodeBayar
  kanal?: KanalId
  qris?: number
  shiftId?: string
  nomor?: number
  pengembalian?: Pengembalian[]
  status?: Transaksi['status']
  tanggal?: string
}): Transaksi {
  const metode = o.metode ?? 'tunai'
  const tot = total(o.gelas, kanalById(o.kanal ?? 'ambil'))
  const tunai = bagianTunai(metode, tot, o.qris ?? 0)
  return {
    id: id(),
    nomor: o.nomor ?? 1,
    tanggal: o.tanggal ?? '2026-12-23',
    shiftId: o.shiftId ?? 's1',
    kasir: 'Wulan',
    nama: '',
    kanal: o.kanal ?? 'ambil',
    gelas: o.gelas,
    total: tot,
    bayar: {
      metode,
      tunai,
      qris: metode === 'qris' ? tot : metode === 'campur' ? (o.qris ?? 0) : 0,
      aplikasi: metode === 'aplikasi' ? tot : 0,
      uang: tunai ? [tunai] : [],
      kembalian: 0,
    },
    pengembalian: o.pengembalian ?? [],
    status: o.status ?? 'lunas',
    antrian: 'menunggu',
    dibayarPada: Date.parse('2026-12-23T10:00:00+07:00'),
  }
}

export function kembali(o: Partial<Pengembalian> & Pick<Pengembalian, 'jenis' | 'nominal' | 'lewat'>): Pengembalian {
  return { id: id(), alasan: '', shiftId: 's1', pada: 0, ...o }
}
