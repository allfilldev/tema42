import type { Metadata, Viewport } from 'next'
import { gabarito } from '@/fonts'
import { Gerbang } from '@/components/Gerbang'
import './globals.css'

export const metadata: Metadata = {
  title: { default: 'Braga Juice, kasir juice bar', template: '%s · Braga Juice' },
  description: 'Tema aplikasi kasir web untuk juice bar oleh All Fill Dev. Satu gelas, satu baris, satu stiker.',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#FFFFFF',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={gabarito.variable}>
      <body>
        <Gerbang>{children}</Gerbang>
      </body>
    </html>
  )
}
