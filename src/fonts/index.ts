import localFont from 'next/font/local'

/** Gabarito variable 500 sampai 900, self-host (PRD 9). Subset latin cukup untuk teks Indonesia. */
export const gabarito = localFont({
  src: './gabarito-latin-wght-normal.woff2',
  weight: '500 900',
  style: 'normal',
  display: 'swap',
  variable: '--font-gabarito',
  adjustFontFallback: 'Arial',
})
