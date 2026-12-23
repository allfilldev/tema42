import { Suspense } from 'react'
import { LayarRiwayat } from '@/components/riwayat/LayarRiwayat'

export default function Halaman() {
  return (
    <Suspense>
      <LayarRiwayat />
    </Suspense>
  )
}
