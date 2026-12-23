/** Cek penyimpanan, mode tanpa simpan, dan penyimpanan penuh (PRD 5.16). */
'use client'
import { buatDb, db, gantiDb } from './db'
import { pastikanAkun } from './aksi/akun'
import { tambahHari, tanggalJakarta } from './waktu'
import { useUi } from '@/store/ui'

/** Saat aplikasi dibuka: tulis lalu hapus satu data uji. */
export async function cekPenyimpanan(): Promise<boolean> {
  try {
    if (typeof indexedDB === 'undefined') return false
    const d = db()
    await d.open()
    await d.meta.put({ kunci: '__uji', nilai: Date.now() })
    await d.meta.delete('__uji')
    // Data baru atau terupgrade dari v1 mendapat akun bawaan (kasir 1234, owner 4321).
    await pastikanAkun()
    return true
  } catch {
    return false
  }
}

/** "Pakai tanpa simpan": fake-indexeddb di memori, dimuat hanya saat dibutuhkan. */
export async function pakaiTanpaSimpan(): Promise<void> {
  const fake = await import('fake-indexeddb')
  const d = buatDb({ indexedDB: new fake.IDBFactory(), IDBKeyRange: fake.IDBKeyRange })
  await d.open()
  gantiDb(d)
  await pastikanAkun()
}

export async function cobaLagi(): Promise<boolean> {
  gantiDb(buatDb())
  return cekPenyimpanan()
}

// ---- penyimpanan penuh ----

/** QuotaExceededError bisa datang langsung atau dibungkus Dexie (inner) atau cause. */
export function adalahPenuh(e: unknown): boolean {
  for (let x: unknown = e, i = 0; x && i < 4; i++) {
    const err = x as { name?: string; inner?: unknown; cause?: unknown }
    if (err.name === 'QuotaExceededError' || err.name === 'NS_ERROR_DOM_QUOTA_REACHED') return true
    x = err.inner ?? err.cause
  }
  return false
}

/**
 * Simulasi penuh untuk uji dan demo: `sessionStorage.setItem('braga-simulasi-penuh', '1')`.
 * Dihapus otomatis saat "Hapus data lebih dari 90 hari" dijalankan.
 */
const SIMULASI = 'braga-simulasi-penuh'
const simulasiPenuh = () => {
  try {
    return sessionStorage.getItem(SIMULASI) === '1'
  } catch {
    return false
  }
}

let ulangi: (() => Promise<void>) | null = null
let jeda: ReturnType<typeof setInterval> | undefined

/**
 * Simpan; bila penyimpanan penuh, datanya ditahan di memori, layar penuh tampil, lalu
 * disimpan ulang otomatis (aksinya idempoten, id sama) sampai berhasil. Promise selesai saat tersimpan.
 */
export function simpanTertahan<T>(label: string, simpan: () => Promise<T>): Promise<T> {
  const coba = async () => {
    if (simulasiPenuh()) throw new DOMException('Simulasi penyimpanan penuh', 'QuotaExceededError')
    return simpan()
  }
  return coba().catch((e) => {
    if (!adalahPenuh(e)) throw e
    return new Promise<T>((selesai, gagal) => {
      ulangi = async () => {
        try {
          const h = await coba()
          ulangi = null
          clearInterval(jeda)
          useUi.getState().setTertahan(null)
          selesai(h)
        } catch (e2) {
          if (adalahPenuh(e2)) return
          ulangi = null
          clearInterval(jeda)
          useUi.getState().setTertahan(null)
          gagal(e2)
        }
      }
      useUi.getState().setTertahan({ label })
      clearInterval(jeda)
      jeda = setInterval(() => ulangi?.(), 15_000)
    })
  })
}

/** Coba simpan ulang data tertahan sekarang. */
export const simpanUlangSekarang = () => ulangi?.() ?? Promise.resolve()

/**
 * Hapus shift yang sudah ditutup lebih dari 90 hari lalu beserta transaksi dan kasnya.
 * Kartu stamp tidak dihapus. Hanya boleh setelah cadangan diunduh (dicek di layar).
 */
export async function hapusDataLama(sekarang = Date.now(), hari = 90): Promise<{ shift: number; transaksi: number }> {
  const batas = tambahHari(tanggalJakarta(sekarang), -hari)
  const d = db()
  const hasil = await d.transaction('rw', [d.shift, d.transaksi, d.kas], async () => {
    const lama = await d.shift.where('tanggal').below(batas).filter((s) => s.ditutupPada !== undefined).toArray()
    const ids = lama.map((s) => s.id)
    const trx = ids.length ? await d.transaksi.where('shiftId').anyOf(ids).primaryKeys() : []
    if (ids.length) {
      await d.transaksi.bulkDelete(trx)
      await d.kas.where('shiftId').anyOf(ids).delete()
      await d.shift.bulkDelete(ids)
    }
    return { shift: ids.length, transaksi: trx.length }
  })
  try {
    sessionStorage.removeItem(SIMULASI)
  } catch {}
  return hasil
}
