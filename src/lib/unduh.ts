'use client'
/** Unduh file dari browser lewat tautan sementara. */
export function unduhFile(nama: string, isi: BlobPart, jenis: string) {
  const url = URL.createObjectURL(new Blob([isi], { type: jenis }))
  const a = document.createElement('a')
  a.href = url
  a.download = nama
  a.rel = 'noopener'
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1_000)
}
