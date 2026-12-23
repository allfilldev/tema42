import { Suspense } from 'react'
import { LayarSelesai } from '@/components/kasir/LayarSelesai'

export default function Halaman() {
  return (
    <Suspense>
      <LayarSelesai />
    </Suspense>
  )
}
