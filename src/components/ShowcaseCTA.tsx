import { studioWaUrl } from '@/content/site'
import { cx } from '@/lib/cx'
import { kelasTombol } from './ui/Tombol'
import { Logo } from './Logo'

/** CTA All Fill Dev, hanya di Login dan Info (PRD 1). Tidak dirender di layout global. */
export function ShowcaseCTA({ varian, className }: { varian: 'login' | 'info'; className?: string }) {
  if (varian === 'login')
    return (
      <div className={cx('flex items-center gap-6 border-t border-garis pt-5', className)}>
        <div className="flex-1">
          <Logo className="h-[30px] w-[150px]" />
          <p className="mt-2 text-base leading-[22px] text-teks-kedua">Mau aplikasi kasir seperti ini untuk usaha Anda?</p>
        </div>
        <a href={studioWaUrl} target="_blank" rel="noopener noreferrer" className={kelasTombol('garis', 'lg', 'text-tinta')}>
          Tanya via WhatsApp
        </a>
      </div>
    )
  return (
    <section aria-label="Tentang tema" className={cx('flex flex-col gap-3.5 rounded-ubin bg-tinta p-[22px] text-white', className)}>
      <Logo warna="terang" className="h-[30px] w-[150px]" />
      <p className="text-lg leading-[25px]">Tema Braga Juice dibuat oleh All Fill Dev. Bisa disesuaikan untuk usaha Anda.</p>
      <a href={studioWaUrl} target="_blank" rel="noopener noreferrer" className={kelasTombol('utama', 'lg', 'text-tinta')}>
        Tanya via WhatsApp
      </a>
    </section>
  )
}
