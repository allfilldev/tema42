/** Aksesibilitas (PRD 10, 14.14): axe-core, aturan yang sama dengan audit aksesibilitas Lighthouse. */
import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { expect, masuk, test, ubin } from './bantu'

async function periksa(page: Page, nama: string) {
  const hasil = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  const berat = hasil.violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => `${nama}: ${v.id} (${v.nodes.length}) ${v.nodes[0]?.target.join(' ')}`)
  expect(berat, nama).toEqual([])
}

const HALAMAN = ['/kasir', '/kasir/antrian', '/kasir/riwayat', '/kasir/kas', '/kasir/tutup-shift', '/kasir/laporan', '/kasir/info']

for (const [label, viewport] of [
  ['tablet', { width: 1280, height: 800 }],
  ['HP', { width: 390, height: 844 }],
] as const) {
  test(`axe ${label}: login, semua halaman kasir, bayar, selesai, dan dialog`, async ({ page }) => {
    await page.setViewportSize(viewport)
    await page.goto('/')
    await expect(page.getByText('Masukkan PIN')).toBeVisible()
    await periksa(page, '/')
    await masuk(page)
    for (const h of HALAMAN) {
      await page.goto(h)
      await expect(page.locator('main, [role=main]').first()).toBeVisible()
      await periksa(page, h)
    }
    await page.goto('/kasir')
    await ubin(page, 'Mangga').click()
    if (label === 'tablet') {
      await page.getByRole('button', { name: 'Bahan habis' }).click()
      await expect(page.getByRole('dialog')).toBeVisible()
      await periksa(page, 'dialog Bahan habis')
      await page.keyboard.press('Escape')
      // Fokus kembali ke pemicunya (PRD 10).
      await expect(page.getByRole('button', { name: 'Bahan habis' })).toBeFocused()
      await page.getByRole('link', { name: 'Bayar', exact: true }).click()
    } else {
      await page.getByRole('button', { name: /Bayar|gelas/ }).last().click()
      await page.getByRole('link', { name: /^Bayar/ }).last().click()
    }
    await expect(page).toHaveURL(/bayar/)
    await periksa(page, '/kasir/bayar')
    await page.getByRole('button', { name: 'Uang pas' }).click()
    await page.getByRole('button', { name: 'Selesai', exact: true }).click()
    await expect(page).toHaveURL(/selesai/)
    await periksa(page, '/kasir/selesai')
  })
}

test('axe /antrian layar pembeli', async ({ page }) => {
  await masuk(page)
  await page.goto('/antrian')
  await periksa(page, '/antrian sebelum Mulai')
  await page.getByRole('button', { name: 'Mulai' }).click()
  await expect(page.getByRole('region', { name: 'Siap diambil' })).toBeVisible()
  await periksa(page, '/antrian')
})
