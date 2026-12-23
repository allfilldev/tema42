'use client'
/** Hook data live dari IndexedDB (PRD 4.2: useLiveQuery). */
import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { db } from './db'
import { bacaPengaturan, PENGATURAN_BAWAAN, type Pengaturan } from './aksi/meta'
import type { BahanId, Shift } from './tipe'

export const MEMUAT = 'memuat' as const

/** Shift terbuka; 'memuat' selama query pertama, undefined bila tidak ada. */
export function useShiftTerbuka(): Shift | undefined | typeof MEMUAT {
  return useLiveQuery(async () => (await db().shift.toArray()).find((s) => !s.ditutupPada) ?? null, [], MEMUAT as never) ?? undefined
}

export function useBahanHabis(): BahanId[] {
  return useLiveQuery(async () => (await db().bahanHabis.toArray()).map((b) => b.bahan as BahanId), [], [] as BahanId[])
}

export function usePengaturan(): Pengaturan {
  return useLiveQuery(() => bacaPengaturan(), [], PENGATURAN_BAWAAN)
}

/** Perkiraan nomor berikutnya di tanggal usaha shift. Nomor baru dikunci saat bayar selesai. */
export function useNomorBerikutnya(tanggal: string | undefined): number | undefined {
  return useLiveQuery(async () => {
    if (!tanggal) return undefined
    const t = await db().transaksi.where('[tanggal+nomor]').between([tanggal, 0], [tanggal, Infinity]).last()
    return (t?.nomor ?? 0) + 1
  }, [tanggal])
}

/** Jumlah pesanan Menunggu untuk lencana nav Antrian. */
export function useJumlahMenunggu(): number {
  return useLiveQuery(() => db().transaksi.where('antrian').equals('menunggu').filter((t) => t.status === 'lunas').count(), [], 0)
}

const MQ = '(min-width: 1024px)'
/** true di tablet dan desktop (≥ 1024 px), false di HP, null sebelum terpasang di klien. */
export function useTablet(): boolean | null {
  return useSyncExternalStore(
    (cb) => {
      const m = matchMedia(MQ)
      m.addEventListener('change', cb)
      return () => m.removeEventListener('change', cb)
    },
    () => matchMedia(MQ).matches,
    () => null,
  )
}

/** Waktu sekarang yang diperbarui tiap `ms`. */
export function useSekarang(ms = 1000): number {
  const [t, setT] = useState(() => Date.now())
  useEffect(() => {
    const i = setInterval(() => setT(Date.now()), ms)
    return () => clearInterval(i)
  }, [ms])
  return t
}
