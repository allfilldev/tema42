import { Suspense } from 'react'
import { LayarPilihan } from '@/components/owner/LayarPilihan'

export default function Halaman() {
  return (
    <Suspense>
      <LayarPilihan />
    </Suspense>
  )
}
