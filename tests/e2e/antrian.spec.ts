/** Dua jendela: kasir dan layar pembeli /antrian (PRD 14.5, 14.6). */
import { expect, masuk, test } from './bantu'

test('Panggil di kasir muncul di /antrian dalam 1 detik, menutup /antrian memunculkan pita di kasir', async ({ page, context }) => {
  await masuk(page)
  const layar = await context.newPage()
  const galatLayar: string[] = []
  layar.on('pageerror', (e) => galatLayar.push(e.message))
  await layar.goto('/antrian')
  await layar.getByRole('button', { name: 'Mulai' }).click()
  const siap = layar.getByRole('region', { name: 'Siap diambil' })
  const racik = layar.getByRole('region', { name: 'Sedang diracik' })
  await expect(racik).toContainText('018')
  // Menunggu tidak tampil di layar pembeli (PRD 5.12, Storyboard 3.3).
  await expect(racik).not.toContainText('021')

  // Jendela kasir di depan; layar pembeli tetap berjalan di jendela lain.
  await page.bringToFront()
  await page.goto('/kasir/antrian')
  const panggil = page.getByRole('article', { name: 'Pesanan 018' }).getByRole('button', { name: 'Panggil', exact: true })
  await expect(panggil).toBeEnabled()
  await expect(siap.locator('[aria-live="polite"]')).not.toContainText('018')
  await panggil.click()
  // Muncul di /antrian dalam 1 detik (PRD 14.6).
  await expect(siap.locator('[aria-live="polite"]')).toContainText('018', { timeout: 1_000 })
  await expect(siap).toContainText('Dinda')

  // Muat ulang /antrian: nomor yang benar tetap tampil dari penyimpanan.
  await layar.bringToFront()
  await layar.reload()
  await layar.getByRole('button', { name: 'Mulai' }).click()
  await expect(layar.getByRole('region', { name: 'Siap diambil' })).toContainText('018')

  await layar.close()
  await page.bringToFront()
  await expect(page.getByText('Layar antrian tidak tersambung')).toBeVisible({ timeout: 3_000 })
  expect(galatLayar).toEqual([])
})
