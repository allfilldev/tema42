import { Suspense } from 'react'
import { LayarMenuOwner } from '@/components/owner/LayarMenuOwner'

export default function Halaman() {
  return (
    <Suspense>
      <LayarMenuOwner />
    </Suspense>
  )
}
