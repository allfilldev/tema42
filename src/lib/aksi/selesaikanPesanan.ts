import { kanalById, total as hitungTotal } from '../harga'
import { lengkapiGelas } from '../gelas'
import { menuTersedia, stop } from '../bahan'
import { bagianQris, bagianTunai, diterima, kembalian, qrisCampurValid } from '../bayar'
import { bisaGratis, hpValid, saldoBaru, stampMasuk } from '../stamp'
import { db } from '../db'
import type { BahanId, GelasDraf, KanalId, MetodeBayar, Transaksi } from '../tipe'
import { AksiGagal, sekarang, wajibShift } from './umum'

export interface InputPesanan {
  /** dibuat saat layar Bayar dibuka, supaya ketukan ganda tidak membuat dua transaksi */
  id: string
  gelas: GelasDraf[]
  nama: string
  kanal: KanalId
  nomorAplikasi?: string
  stamp?: { hp: string; nama: string }
  metode: MetodeBayar
  /** bagian QRIS untuk metode campur */
  qris?: number
  /** uang tunai yang diterima */
  uang: number[]
}

/**
 * Selesaikan pesanan dalam satu transaksi Dexie (PRD 5.9): cek shift dan bahan, ambil nomor,
 * simpan transaksi Menunggu, ubah saldo stamp, kosongkan draft. Idempoten terhadap `id`.
 */
export async function selesaikanPesanan(o: InputPesanan): Promise<Transaksi> {
  if (!o.gelas.length) throw new AksiGagal('Keranjang masih kosong.')
  const ojol = o.kanal !== 'ambil'
  if (ojol && !o.nomorAplikasi?.trim()) throw new AksiGagal('Isi nomor aplikasi.')
  const kanal = kanalById(o.kanal)
  const d = db()

  return d.transaction('rw', [d.shift, d.transaksi, d.stamp, d.bahanHabis, d.meta], async () => {
    const ada = await d.transaksi.get(o.id)
    if (ada) return ada

    const shift = await wajibShift(d)
    const habis = (await d.bahanHabis.toArray()).map((b) => b.bahan as BahanId)
    const kena = o.gelas.find((g) => stop(g, habis).length)
    if (kena) throw new AksiGagal('Ada gelas yang bahannya habis. Ganti gelasnya dulu.')
    if (o.gelas.some((g) => !menuTersedia(g))) throw new AksiGagal('Ada menu yang tidak dijual lagi. Ganti gelasnya dulu.')

    // Ojol tidak bisa memakai stamp; gratis maksimal satu gelas, bukan Tambahan.
    const stampDipakai = !ojol && o.stamp && hpValid(o.stamp.hp) ? o.stamp : undefined
    let gelasDraf = o.gelas.map((g) => ({ ...g, gratis: !!stampDipakai && g.gratis }))
    const iGratis = gelasDraf.findIndex((g) => g.gratis)
    gelasDraf = gelasDraf.map((g, i) => ({ ...g, gratis: g.gratis && i === iGratis }))
    const gelas = gelasDraf.map((g) => lengkapiGelas(g, kanal))
    if (gelas.some((g) => g.gratis && g.tambahan)) throw new AksiGagal('Tambahan tidak bisa digratiskan.')
    const total = hitungTotal(gelasDraf, kanal)

    if (o.metode === 'campur' && !qrisCampurValid(o.qris ?? 0, total)) throw new AksiGagal('Bagian QRIS harus lebih dari 0 dan kurang dari total.')
    const metode: MetodeBayar = total === 0 ? 'tunai' : o.metode
    const tunai = bagianTunai(metode, total, o.qris ?? 0)
    const uang = metode === 'tunai' || metode === 'campur' ? o.uang : []
    if (diterima(uang) < tunai) throw new AksiGagal('Uang tunai kurang.')

    // Nomor berikutnya di tanggal usaha shift, lewat indeks [tanggal+nomor].
    const terakhir = await d.transaksi.where('[tanggal+nomor]').between([shift.tanggal, 0], [shift.tanggal, Infinity]).last()
    const nomor = (terakhir?.nomor ?? 0) + 1

    let stamp: Transaksi['stamp']
    if (stampDipakai) {
      const pakai = gelas.some((g) => g.gratis)
      const masuk = stampMasuk(gelas, o.kanal)
      const kartu = await d.stamp.get(stampDipakai.hp)
      const saldo = kartu?.saldo ?? 0
      if (pakai && !bisaGratis(saldo)) throw new AksiGagal('Saldo stamp belum cukup untuk gelas gratis.')
      const nama = kartu?.nama ?? stampDipakai.nama.trim()
      if (!nama) throw new AksiGagal('Isi nama pemilik kartu stamp.')
      await d.stamp.put({ hp: stampDipakai.hp, nama, saldo: saldoBaru(saldo, pakai, masuk), dibuatPada: kartu?.dibuatPada ?? sekarang() })
      stamp = { hp: stampDipakai.hp, nama, masuk, pakai }
    }

    const t: Transaksi = {
      id: o.id,
      nomor,
      tanggal: shift.tanggal,
      shiftId: shift.id,
      kasir: shift.kasir,
      nama: o.nama.trim().slice(0, 24),
      kanal: o.kanal,
      ...(ojol ? { nomorAplikasi: o.nomorAplikasi!.trim() } : {}),
      gelas,
      total,
      bayar: {
        metode,
        tunai,
        qris: bagianQris(metode, total, o.qris ?? 0),
        aplikasi: metode === 'aplikasi' ? total : 0,
        uang,
        kembalian: kembalian(uang, tunai),
      },
      pengembalian: [],
      ...(stamp ? { stamp } : {}),
      status: 'lunas',
      antrian: 'menunggu',
      dibayarPada: sekarang(),
    }
    await d.transaksi.add(t)
    await d.meta.delete('draft')
    return t
  })
}
