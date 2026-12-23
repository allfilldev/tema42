/**
 * Kontak All Fill Dev untuk ShowcaseCTA (PRD 1, 11). Hanya dipakai di Login dan Info.
 * URL tema belum ditentukan (PRD 15.2), diganti saat deploy.
 */
export const site = {
  url: 'https://temaN.allfilldev.com',
  contact: {
    whatsapp: '62895326422692',
  },
  studio: {
    name: 'All Fill Dev',
    message: 'Halo All Fill Dev, saya tertarik dengan tema Braga Juice (aplikasi kasir juice bar).',
  },
} as const

export const studioWaUrl = `https://wa.me/${site.contact.whatsapp}?text=${encodeURIComponent(site.studio.message)}`
