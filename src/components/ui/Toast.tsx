'use client'
import { useUi } from '@/store/ui'
import { cx } from '@/lib/cx'

/** Toast tunggal di kiri bawah dengan aksi opsional, misalnya "Urungkan" (PRD 5.3). */
export function Toast({ className }: { className?: string }) {
  const toast = useUi((s) => s.toast)
  const tutup = useUi((s) => s.tutupToast)
  return (
    <div aria-live="polite" className={cx('pointer-events-none fixed inset-x-3 top-3 z-50 lg:inset-x-auto lg:top-auto lg:bottom-5 lg:left-5', className)}>
      {toast && (
        <div
          key={toast.id}
          className="pointer-events-auto flex animate-masuk items-center gap-2 rounded-tombol bg-tinta py-1 pr-1 pl-[18px] text-base font-semibold text-white"
        >
          <span className="py-3">{toast.pesan}</span>
          {toast.aksi && (
            <button
              type="button"
              onClick={() => {
                toast.aksi?.jalankan()
                tutup()
              }}
              // biru es boleh sebagai teks di panel gelap (PRD 9)
              className="h-12 bg-transparent px-3.5 text-base font-bold text-es"
            >
              {toast.aksi.label}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
