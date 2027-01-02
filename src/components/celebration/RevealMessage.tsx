import { useRef } from 'react'
import { Link } from '@tanstack/react-router'
import { useGSAP } from '@gsap/react'

import { burstConfetti } from '#/lib/celebration/particles.ts'
import { gsap, SplitText } from '#/lib/gsap.ts'
import { useTheme } from '#/lib/theme/ThemeProvider.tsx'

export function RevealMessage({ intakeName }: { intakeName: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const { resolved } = useTheme()

  useGSAP(
    () => {
      if (!ref.current) return
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

      const headline = ref.current.querySelector('[data-reveal-headline]')
      const rest = ref.current.querySelectorAll('[data-reveal-rest]')
      const split = headline
        ? SplitText.create(headline, { type: 'words', autoSplit: true })
        : null
      if (split) {
        gsap.from(split.words, {
          y: 46,
          opacity: 0,
          stagger: 0.09,
          duration: 0.9,
          ease: 'power3.out',
        })
      }
      gsap.from(rest, { y: 24, opacity: 0, stagger: 0.14, duration: 0.7, delay: 0.7 })
      return () => split?.revert()
    },
    { scope: ref },
  )

  return (
    <div ref={ref} className="flex flex-col items-center gap-6 text-center">
      <p
        data-reveal-headline
        className="font-display text-foil text-5xl leading-[1.05] font-semibold text-balance sm:text-6xl md:text-7xl"
      >
        Congratulations, Class of 2026!
      </p>
      <p data-reveal-rest className="max-w-xl text-lg text-pretty text-ink-muted">
        The tassels are turned. {intakeName} — you did it. 🎓
      </p>
      <div data-reveal-rest className="flex flex-wrap items-center justify-center gap-4">
        <Link
          to="/graduates"
          className="facet-gold rounded-xl px-7 py-3 font-semibold shadow-lg transition-transform hover:scale-[1.03] active:scale-95"
        >
          Find your card
        </Link>
        <button
          type="button"
          onClick={() => void burstConfetti(resolved)}
          className="glass rounded-xl px-7 py-3 font-semibold text-ink transition-transform hover:scale-[1.03] active:scale-95"
        >
          More confetti ↻
        </button>
      </div>
    </div>
  )
}
