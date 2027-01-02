import { confetti } from '@tsparticles/confetti'
import { fireworks } from '@tsparticles/fireworks'

import { particlePalettes } from '#/lib/theme/scene-palettes.ts'
import type { ResolvedTheme } from '#/lib/theme/ThemeProvider.tsx'

type FireworksInstance = NonNullable<Awaited<ReturnType<typeof fireworks.create>>>

// tsParticles v4 forbids calling plugin registration APIs after the engine
// initializes on the first load(). Register both bundles upfront together.
let particlesReady: Promise<void> | null = null
function ensureParticlesReady(): Promise<void> {
  if (!particlesReady) {
    particlesReady = Promise.all([confetti.init(), fireworks.init()])
      .then(() => undefined)
      .catch((err) => {
        particlesReady = null
        throw err
      })
  }
  return particlesReady
}

/** two side-angle bursts — the light preset for graduation-card "Celebrate" buttons */
export async function burstConfetti(theme: ResolvedTheme, scale = 1) {
  await ensureParticlesReady()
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
  let cancelled = false
  let interval: ReturnType<typeof setInterval> | null = null
  let timeout: ReturnType<typeof setTimeout> | null = null

  void ensureParticlesReady().then(() => {
    if (cancelled) return
    const fire = () => {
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
    }
    fire()
    interval = setInterval(fire, 380)
    timeout = setTimeout(() => {
      if (interval) clearInterval(interval)
    }, durationMs)
  })

  return () => {
    cancelled = true
    if (interval) clearInterval(interval)
    if (timeout) clearTimeout(timeout)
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
  await ensureParticlesReady()
  const canvas = document.createElement('canvas')
  const resize = () => {
    canvas.width = window.innerWidth
    canvas.height = window.innerHeight
  }
  resize()
  Object.assign(canvas.style, {
    position: 'fixed',
    inset: '0',
    width: '100vw',
    height: '100vh',
    pointerEvents: 'none',
    zIndex: '45',
  })
  document.body.appendChild(canvas)
  window.addEventListener('resize', resize)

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
    window.removeEventListener('resize', resize)
    canvas.remove()
    return { stop: () => {} }
  }

  let stopped = false
  return {
    stop: () => {
      if (stopped) return
      stopped = true
      window.removeEventListener('resize', resize)
      instance?.stop()
      // let in-flight sparks fade before tearing the canvas down
      setTimeout(() => {
        instance?.destroy()
        canvas.remove()
      }, 2500)
    },
  }
}
