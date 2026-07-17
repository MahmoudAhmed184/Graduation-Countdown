import { confetti } from '@tsparticles/confetti'
import { fireworks, type FireworksInstance } from '@tsparticles/fireworks'

import { particlePalettes } from '#/lib/theme/scene-palettes.ts'
import type { ResolvedTheme } from '#/lib/theme/ThemeProvider.tsx'

/** two side-angle bursts — the light preset for graduation-card "Celebrate" buttons */
export async function burstConfetti(theme: ResolvedTheme, scale = 1) {
  const colors = particlePalettes[theme]
  const shared = {
    spread: 55,
    particleCount: Math.round(90 * scale),
    startVelocity: 55,
    gravity: 1,
    ticks: 220,
    colors,
  }
  await Promise.all([
    confetti({ ...shared, angle: 60, position: { x: 0, y: 65 } }),
    confetti({ ...shared, angle: 120, position: { x: 100, y: 65 } }),
  ])
}

/** top-edge confetti rain; returns a cancel function (used at the `settle` label) */
export function rainConfetti(theme: ResolvedTheme, durationMs = 8000): () => void {
  const colors = particlePalettes[theme]
  const interval = setInterval(() => {
    void confetti({
      particleCount: 26,
      angle: 270,
      spread: 70,
      startVelocity: 12,
      gravity: 0.65,
      drift: Math.random() * 2 - 1,
      ticks: 420,
      position: { x: 4 + Math.random() * 92, y: -4 },
      colors,
    })
  }, 380)
  const timeout = setTimeout(() => clearInterval(interval), durationMs)
  return () => {
    clearInterval(interval)
    clearTimeout(timeout)
  }
}

export interface FireworksShow {
  stop: () => void
}

/**
 * Continuous firework show on our own fullscreen canvas (the bundle's
 * auto-created canvas lands unstyled in normal flow, below the fold).
 */
export async function startFireworks(theme: ResolvedTheme): Promise<FireworksShow> {
  const canvas = document.createElement('canvas')
  canvas.width = window.innerWidth
  canvas.height = window.innerHeight
  Object.assign(canvas.style, {
    position: 'fixed',
    inset: '0',
    width: '100vw',
    height: '100vh',
    pointerEvents: 'none',
    zIndex: '45',
  })
  document.body.appendChild(canvas)

  let instance: FireworksInstance | undefined
  try {
    instance = await fireworks.create(canvas, {
      colors: particlePalettes[theme],
      rate: 12,
      speed: { min: 12, max: 26 },
      gravity: 6,
      brightness: { min: 15, max: 35 },
      sounds: false,
    })
  } catch {
    canvas.remove()
    return { stop: () => {} }
  }

  return {
    stop: () => {
      instance?.stop()
      // let in-flight sparks fade before tearing the canvas down
      setTimeout(() => canvas.remove(), 2500)
    },
  }
}
