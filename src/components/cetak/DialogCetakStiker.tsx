'use client'
import { judulGelas, ringkasKustom } from '@/lib/gelas'
import { gelasStiker } from '@/lib/laporan'
import { labelPesanan } from '@/lib/label'
import { nomor as fmtNomor } from '@/lib/format'
import { cetakStiker } from '@/lib/cetak'
import { Ikon } from '@/components/Ikon'
import { Dialog } from '@/components/ui/Dialog'
import { Sheet } from '@/components/ui/Sheet'
import { Tombol } from '@/components/ui/Tombol'
import type { Transaksi } from '@/lib/tipe'

/**
 * Cetak ulang stiker (PRD 5.18): daftar gelas, cetak semua atau satu stiker.
 * Dipakai tautan di Antrian dan tombol "Cetak stiker" di Riwayat.
 */
export function DialogCetakStiker({ t, tablet, onTutup }: { t: Transaksi; tablet: boolean; onTutup: () => void }) {
  const stiker = gelasStiker(t)
  const judul = `Stiker ${fmtNomor(t.nomor)}${labelPesanan(t) ? `, ${labelPesanan(t)}` : ''}`
  const isi = (
    <>
      {stiker.length ? (
        <div className="flex min-h-0 flex-col overflow-y-auto">
          {stiker.map((g, i) => {
            const k = ringkasKustom(g)
            return (
              <div key={g.id} className="flex min-h-15 items-center gap-3 border-b border-garis py-1.5">
                <span className="w-16 shrink-0 text-[15px] text-teks-kedua">
                  {i + 1} dari {stiker.length}
                </span>
                <span className="min-w-0 flex-1 text-[17px] leading-[21px] font-bold">
                  {judulGelas(g)}
                  {k && <span className="block text-[15px] leading-[19px] font-extrabold text-es-gelap uppercase">{k}</span>}
                </span>
                <Tombol className="px-4" aria-label={`Cetak stiker ${i + 1}, ${judulGelas(g)}`} onClick={() => cetakStiker(t, [g.id])}>
                  Cetak
                </Tombol>
              </div>
            )
          })}
        </div>
      ) : (
        <p className="text-[17px] text-teks-kedua">Pesanan ini hanya berisi Tambahan, jadi tidak ada stiker gelas.</p>
      )}
      <div className="flex shrink-0 gap-2.5">
        <Tombol className={tablet ? 'h-15 text-lg' : 'h-14'} onClick={onTutup}>
          Tutup
        </Tombol>
        {stiker.length > 0 && (
          <Tombol varian="utama" ikon={<Ikon nama="cetak" ukuran={22} />} className={tablet ? 'h-15 flex-1 text-xl font-extrabold' : 'h-14 flex-1 text-lg font-extrabold'} onClick={() => cetakStiker(t)}>
            Cetak semua {stiker.length} stiker
          </Tombol>
        )}
      </div>
    </>
  )
  return tablet ? (
    <Dialog judul={judul} onTutup={onTutup} className="max-h-[90dvh] w-[560px]">
      {isi}
    </Dialog>
  ) : (
    <Sheet label={judul} onTutup={onTutup} tinggi="max-h-[85%]">
      <h2 className="shrink-0 text-2xl font-extrabold">{judul}</h2>
      {isi}
    </Sheet>
  )
}
