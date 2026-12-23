import type { Metadata } from 'next'
import { KasirShell } from '@/components/kasir/KasirShell'

export const metadata: Metadata = { title: 'Panel owner', robots: { index: false, follow: false } }

/** Panel owner: penjaga rute yang sama dengan kasir, khusus role owner, tanpa syarat shift. */
export default function OwnerLayout({ children }: { children: React.ReactNode }) {
  return <KasirShell panel="owner">{children}</KasirShell>
}
