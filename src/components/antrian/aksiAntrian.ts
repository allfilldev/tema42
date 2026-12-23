'use client'
import { panggil as panggilDb } from '@/lib/aksi'
import { kirim, useSaluran } from '@/lib/saluran'
import { bacaPengaturan } from '@/lib/aksi/meta'
import { bunyiPanggil, siapkanBunyi } from '@/lib/bunyi'
import { labelPesanan } from '@/lib/label'
import { toastGagal, useUi } from '@/store/ui'

/**
 * Panggil: simpan status Siap, beri tahu /antrian, tampilkan nomor besar 5 detik.
 * Bila layar pembeli tidak tersambung, bunyi keluar dari perangkat kasir.
 */
export async function panggilPesanan(id: string) {
  siapkanBunyi()
  try {
    const t = await panggilDb(id)
    kirim({ jenis: 'panggil', id: t.id, nomor: t.nomor, nama: labelPesanan(t), pada: t.dipanggilPada ?? Date.now() })
    useUi.getState().tampilkanPanggilan(t.nomor, labelPesanan(t))
    const p = await bacaPengaturan()
    if (p.bunyi && useSaluran.getState().status !== 'tersambung') bunyiPanggil()
  } catch (e) {
    toastGagal(e)
  }
}
