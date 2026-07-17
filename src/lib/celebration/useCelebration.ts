import { useCallback } from 'react'
import { gsap } from '#/lib/gsap.ts'
import { duckAmbient, playSfx, restoreAmbient } from '#/lib/sound/sound.ts'
import { useTheme } from '#/lib/theme/ThemeProvider.tsx'

import { useCelebrationStore } from './celebration-store.ts'
import { burstConfetti, rainConfetti, startFireworks, type FireworksShow } from './particles.ts'

/**
 * The zero-hour master timeline:
 * freeze → shatter → camera → toss → pyro → reveal → settle
 *
 * GSAP mutates DOM digits (Physics2D) and the registered Three camera/caps
 * directly; React only learns about the two state changes that matter
 * (revealed, done).
 */
export function useCelebration() {
  const { resolved } = useTheme()
  const status = useCelebrationStore((s) => s.status)
  const revealed = useCelebrationStore((s) => s.revealed)

  const celebrate = useCallback(() => {
    const store = useCelebrationStore.getState()
    if (store.status !== 'idle') return
    store.setStatus('running')

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const countdown = document.querySelector<HTMLElement>('[data-countdown]')

    if (reducedMotion || !countdown) {
      // elegant crossfade — the moment still lands, statically
      if (countdown) {
        gsap.to(countdown, { opacity: 0, duration: 0.6, ease: 'power1.out' })
      }
      void burstConfetti(resolved, 0.45)
      window.setTimeout(() => {
        store.setRevealed(true)
        store.setStatus('done')
      }, 650)
      return
    }

    const digits = countdown.querySelectorAll('[data-digit]')
    const units = countdown.querySelectorAll('.glass')
    const header = document.querySelector('header')

    let fireworksShow: Promise<FireworksShow> | null = null
    let stopRain: (() => void) | null = null

    const tl = gsap.timeline()

    // freeze — a held gold breath
    tl.addLabel('freeze', 0)
      .call(() => duckAmbient(), [], 'freeze')
      .to(
        countdown.querySelectorAll('.font-numeric'),
        { color: 'var(--gold)', textShadow: '0 0 28px var(--glow)', duration: 0.3 },
        'freeze',
      )
      .to(header, { opacity: 0.15, duration: 0.5 }, 'freeze')

    // shatter — the countdown explodes upward
    tl.addLabel('shatter', 0.6)
      .call(() => playSfx('whoosh-deep'), [], 'shatter')
      .to(
        digits,
        {
          physics2D: {
            velocity: 'random(420, 760)',
            angle: 'random(240, 300)',
            gravity: 950,
          },
          rotation: 'random(-200, 200)',
          opacity: 0,
          duration: 2.4,
          stagger: 0.018,
          ease: 'none',
        },
        'shatter',
      )
      .to(units, { opacity: 0, scale: 0.88, duration: 0.9, ease: 'power2.in' }, 'shatter+=0.35')
      .to('[data-hero-chrome]', { opacity: 0, duration: 0.8, ease: 'power2.in' }, 'shatter+=0.2')
      .set(countdown, { pointerEvents: 'none' })

    // camera — dolly in and tilt up toward the cap ring
    tl.addLabel('camera', 1.2).call(
      () => {
        const camera = useCelebrationStore.getState().camera
        if (!camera) return
        gsap.to(camera.position, {
          z: 8,
          y: 1.8,
          duration: 2.2,
          ease: 'power2.inOut',
          onUpdate: () => camera.lookAt(0, 1, 0),
        })
      },
      [],
      'camera',
    )

    // toss — every cap goes up
    tl.addLabel('toss', 2.2).call(
      () => useCelebrationStore.getState().capsApi?.toss(),
      [],
      'toss',
    )

    // pyro — fireworks + confetti rain
    tl.addLabel('pyro', 3.0)
      .call(
        () => {
          fireworksShow = startFireworks(resolved)
        },
        [],
        'pyro',
      )
      .call(
        () => {
          stopRain = rainConfetti(resolved, 8000)
        },
        [],
        'pyro+=0.4',
      )
      .call(
        () => {
          // randomized firework pops riding the show
          const pops = ['pop-1', 'pop-2', 'pop-3'] as const
          for (let i = 0; i < 8; i++) {
            setTimeout(() => playSfx(pops[i % 3]), 300 + Math.random() * 5200)
          }
        },
        [],
        'pyro',
      )

    // reveal — the message lands
    tl.addLabel('reveal', 4.5)
      .call(
        () => {
          playSfx('horn')
          setTimeout(() => playSfx('cheer'), 350)
          useCelebrationStore.getState().setRevealed(true)
        },
        [],
        'reveal',
      )

    // settle — pyro drains, chrome returns, site rests in celebrated state
    tl.addLabel('settle', 9.5)
      .call(
        () => {
          void fireworksShow?.then((show) => show.stop())
          stopRain?.()
          const camera = useCelebrationStore.getState().camera
          if (camera) {
            gsap.to(camera.position, {
              z: 10,
              y: 1,
              duration: 2,
              ease: 'power2.inOut',
              onUpdate: () => camera.lookAt(0, 0.6, 0),
            })
          }
        },
        [],
        'settle',
      )
      .to(header, { opacity: 1, duration: 0.9 }, 'settle')
      .call(() => restoreAmbient(), [], 'settle')
      .call(() => useCelebrationStore.getState().setStatus('done'), [], 'settle+=1')
  }, [resolved])

  return { status, revealed, celebrate }
}
