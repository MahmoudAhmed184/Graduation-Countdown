import { Link } from '@tanstack/react-router'
import { BarChart3, Code2, Palette } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'

import { SplitHeadline } from '#/components/shared/SplitHeadline.tsx'
import type { Track } from '#/db/schema.ts'

const tracks: Array<{
  key: Track
  name: string
  blurb: string
  icon: typeof Code2
  accent: string
  glow: string
}> = [
  {
    key: 'open_source',
    name: 'Open Source',
    blurb:
      'Full-stack builders on open foundations — Linux, databases, APIs, and the web from first request to final deploy.',
    icon: Code2,
    accent: 'text-track-os',
    glow: 'from-track-os/25',
  },
  {
    key: 'pd_bi',
    name: 'PD & BI',
    blurb:
      'Data people. Pipelines, warehouses, and dashboards that turn raw rows into decisions leadership actually trusts.',
    icon: BarChart3,
    accent: 'text-track-pdbi',
    glow: 'from-track-pdbi/25',
  },
  {
    key: 'ui_ux',
    name: 'UI/UX',
    blurb:
      'Designers of the human side — research, flows, prototypes, and interfaces people love before they understand why.',
    icon: Palette,
    accent: 'text-track-uiux',
    glow: 'from-track-uiux/25',
  },
]

export function TracksSection({ trackCounts }: { trackCounts: Record<string, number> }) {
  const reducedMotion = useReducedMotion()

  return (
    <section className="mx-auto max-w-6xl px-6 py-24">
      <p className="mb-3 text-sm font-semibold tracking-[0.22em] text-crimson uppercase">
        Three tracks
      </p>
      <SplitHeadline
        as="h2"
        className="font-display max-w-2xl text-4xl font-semibold text-balance sm:text-5xl"
      >
        One intake, three ways to build the future.
      </SplitHeadline>

      <div className="mt-14 grid gap-6 md:grid-cols-3">
        {tracks.map((track, i) => (
          <motion.div
            key={track.key}
            initial={reducedMotion ? false : { opacity: 0, y: 32 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.55, ease: 'easeOut', delay: i * 0.12 }}
            whileHover={reducedMotion ? undefined : { y: -6 }}
            className="group relative"
          >
            <div
              className={`absolute -inset-2 rounded-3xl bg-gradient-to-b ${track.glow} to-transparent opacity-0 blur-xl transition-opacity duration-500 group-hover:opacity-100`}
              aria-hidden
            />
            <Link
              to="/graduates"
              search={{ track: track.key }}
              className="glass relative flex h-full flex-col gap-4 rounded-2xl p-8"
            >
              <track.icon className={`size-9 ${track.accent}`} aria-hidden />
              <h3 className="font-display text-2xl font-semibold">{track.name}</h3>
              <p className="flex-1 text-sm leading-relaxed text-ink-muted">{track.blurb}</p>
              <p className={`text-sm font-semibold ${track.accent}`}>
                {trackCounts[track.key] ?? 0} graduates →
              </p>
            </Link>
          </motion.div>
        ))}
      </div>
    </section>
  )
}
