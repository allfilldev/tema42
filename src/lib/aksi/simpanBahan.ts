import { db } from '../db'
import type { BahanId } from '../tipe'
import { sekarang } from './umum'

/** Simpan daftar bahan habis. Status tetap sampai diubah, termasuk ke hari berikutnya (PRD 5.7). */
export async function simpanBahan(habis: readonly BahanId[]): Promise<void> {
  const d = db()
  await d.transaction('rw', d.bahanHabis, async () => {
    const lama = await d.bahanHabis.toArray()
    const hapus = lama.filter((b) => !habis.includes(b.bahan)).map((b) => b.bahan)
    const baru = habis.filter((b) => !lama.some((x) => x.bahan === b)).map((bahan) => ({ bahan, sejak: sekarang() }))
    await d.bahanHabis.bulkDelete(hapus)
    await d.bahanHabis.bulkAdd(baru)
  })
}

/** "Sudah ada lagi" untuk satu bahan. */
export async function bahanAdaLagi(b: BahanId): Promise<void> {
  await db().bahanHabis.delete(b)
}
