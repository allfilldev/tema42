'use client'
/** Foto unggahan owner (Milestone 3): diperkecil ke 512 × 512 webp, disimpan di tabel foto. */
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from './db'
import { uid } from './id'
import { AksiGagal } from './aksi/umum'

export const UKURAN_FOTO = 512
const MAKS_BYTE = 10 * 1024 * 1024

/** Potong tengah jadi persegi, kecilkan ke 512 px, simpan sebagai webp (jpeg bila webp tidak didukung). */
export async function kecilkanFoto(file: File): Promise<Blob> {
  if (!file.type.startsWith('image/')) throw new AksiGagal('Pilih file gambar (JPG, PNG, atau WEBP).')
  if (file.size > MAKS_BYTE) throw new AksiGagal('Foto terlalu besar. Maksimal 10 MB.')
  let gambar: ImageBitmap
  try {
    gambar = await createImageBitmap(file)
  } catch {
    throw new AksiGagal('Foto tidak bisa dibaca. Coba foto lain.')
  }
  const sisi = Math.min(gambar.width, gambar.height)
  const kanvas = document.createElement('canvas')
  kanvas.width = UKURAN_FOTO
  kanvas.height = UKURAN_FOTO
  const c = kanvas.getContext('2d')
  if (!c) throw new AksiGagal('Browser ini tidak bisa mengolah foto.')
  c.imageSmoothingQuality = 'high'
  c.drawImage(gambar, (gambar.width - sisi) / 2, (gambar.height - sisi) / 2, sisi, sisi, 0, 0, UKURAN_FOTO, UKURAN_FOTO)
  gambar.close()
  const hasil = (tipe: string) => new Promise<Blob | null>((ok) => kanvas.toBlob(ok, tipe, 0.85))
  const blob = (await hasil('image/webp')) ?? (await hasil('image/jpeg'))
  if (!blob) throw new AksiGagal('Foto tidak bisa diolah. Coba foto lain.')
  return blob
}

/** Simpan foto baru, kembalikan id-nya. Foto yang tidak dipakai lagi dihapus saat katalog disimpan. */
export async function simpanFoto(blob: Blob): Promise<string> {
  const id = uid('f-')
  await db().foto.add({ id, blob, tipe: blob.type, dibuatPada: Date.now() })
  return id
}

// Object URL per foto, dipakai ulang selama tab terbuka (foto jarang berubah, id foto tidak pernah dipakai ulang).
const urlFoto = new Map<string, string>()

/** URL foto unggahan; undefined selama memuat atau bila foto tidak ada. */
export function useFotoUrl(id: string | undefined): string | undefined {
  return useLiveQuery(async () => {
    if (!id) return undefined
    const ada = urlFoto.get(id)
    if (ada) return ada
    const f = await db().foto.get(id)
    if (!f) return undefined
    const url = URL.createObjectURL(f.blob)
    urlFoto.set(id, url)
    return url
  }, [id])
}
