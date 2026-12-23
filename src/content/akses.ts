/** Akses per role (keputusan Alan: kasir hanya halaman operasional). */
import type { Role } from '@/lib/tipe'

/** Rute khusus owner. Rute lain di /kasir terbuka untuk kasir dan owner. */
export const KHUSUS_OWNER = ['/kasir/laporan', '/owner'] as const

const cocok = (path: string, awalan: string) => path === awalan || path.startsWith(`${awalan}/`)

export const khususOwner = (path: string) => KHUSUS_OWNER.some((p) => cocok(path, p))

export const bolehBuka = (path: string, role: Role | undefined) => role === 'owner' || (role === 'kasir' && !khususOwner(path))
