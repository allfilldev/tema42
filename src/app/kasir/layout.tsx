import type { Metadata } from 'next'
import { KasirShell } from '@/components/kasir/KasirShell'

export const metadata: Metadata = { robots: { index: false, follow: false } }

export default function KasirLayout({ children }: { children: React.ReactNode }) {
  return <KasirShell>{children}</KasirShell>
}
