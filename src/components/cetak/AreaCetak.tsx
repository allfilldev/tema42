'use client'
import { useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { useCetak } from '@/lib/cetak'
import { RingkasanShift, Stiker, Struk } from './Cetakan'

const tanpaLangganan = () => () => {}

/**
 * Area cetak (PRD 5.10): anak langsung <body>, tersembunyi di layar,
 * satu-satunya yang tampil saat @media print.
 */
export function AreaCetak() {
  const isi = useCetak((s) => s.isi)
  const klien = useSyncExternalStore(tanpaLangganan, () => true, () => false)
  if (!klien) return null
  return createPortal(
    <div id="area-cetak" aria-hidden="true" data-jenis={isi?.jenis}>
      {isi?.jenis === 'stiker' && isi.halaman.map((h) => <Stiker key={h.kunci} h={h} />)}
      {isi?.jenis === 'struk' && <Struk t={isi.t} />}
      {isi?.jenis === 'ringkasan' && <RingkasanShift data={isi.data} />}
    </div>,
    document.body,
  )
}
