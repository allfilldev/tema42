import type { NextConfig } from 'next'

/** Harus lolos dengan output: 'export' (PRD 4.1). Set BRAGA_EXPORT=1 untuk ekspor statis ke out/. */
const nextConfig: NextConfig = {
  poweredByHeader: false,
  ...(process.env.BRAGA_EXPORT === '1' ? { output: 'export' as const } : {}),
  images: { unoptimized: true },
}

export default nextConfig
