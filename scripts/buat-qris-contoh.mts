/** Buat public/qris-contoh.svg berisi teks CONTOH. Bukan QRIS sungguhan (PRD 11). */
import { writeFileSync } from 'node:fs'
import QRCode from 'qrcode'

const svg = await QRCode.toString('CONTOH · Braga Juice · bukan QRIS sungguhan', {
  type: 'svg',
  margin: 1,
  errorCorrectionLevel: 'M',
  color: { dark: '#0E1B20', light: '#FFFFFF' },
})
writeFileSync(new URL('../public/qris-contoh.svg', import.meta.url), svg)
console.log('public/qris-contoh.svg dibuat')
