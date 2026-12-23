'use client'
/** Bunyi panggil dengan Web Audio: dua nada pendek. Browser butuh satu ketukan sebelum audio boleh berbunyi. */

let ctx: AudioContext | null = null

export function siapkanBunyi(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AC) return null
  if (!ctx) ctx = new AC()
  if (ctx.state === 'suspended') ctx.resume().catch(() => {})
  return ctx
}

export function bunyiPanggil() {
  const c = siapkanBunyi()
  if (!c || c.state !== 'running') return
  const nada = (frek: number, mulai: number) => {
    const o = c.createOscillator()
    const g = c.createGain()
    o.type = 'sine'
    o.frequency.value = frek
    g.gain.setValueAtTime(0.0001, c.currentTime + mulai)
    g.gain.exponentialRampToValueAtTime(0.35, c.currentTime + mulai + 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + mulai + 0.5)
    o.connect(g).connect(c.destination)
    o.start(c.currentTime + mulai)
    o.stop(c.currentTime + mulai + 0.55)
  }
  nada(880, 0)
  nada(660, 0.32)
}
