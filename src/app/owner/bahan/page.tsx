import { Suspense } from 'react'
import { LayarBahanOwner } from '@/components/owner/LayarBahanOwner'

export default function Halaman() {
  return (
    <Suspense>
      <LayarBahanOwner />
    </Suspense>
  )
}
