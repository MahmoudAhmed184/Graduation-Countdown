import { useEffect, useRef, useState } from 'react'
import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { Search } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'

import { AvatarFrame } from '#/components/shared/AvatarFrame.tsx'
import { TrackChip, trackMeta } from '#/components/shared/BadgeChip.tsx'
import { SplitHeadline } from '#/components/shared/SplitHeadline.tsx'
import { Input } from '#/components/ui/input'
import { TRACKS, type Track } from '#/db/schema.ts'
import { cn } from '#/lib/utils.ts'
import { getGraduatesDirectory } from '#/server/public.ts'

interface GraduatesSearch {
  track?: Track
  q?: string
}

export const Route = createFileRoute('/graduates')({
  validateSearch: (search: Record<string, unknown>): GraduatesSearch => ({
    track: TRACKS.includes(search.track as Track) ? (search.track as Track) : undefined,
    q: typeof search.q === 'string' && search.q.trim() ? search.q.trim() : undefined,
  }),
  loaderDeps: ({ search }) => ({ track: search.track, q: search.q }),
  loader: ({ deps }) => getGraduatesDirectory({ data: { track: deps.track, search: deps.q } }),
  component: GraduatesPage,
})

const filterChips = [
  { value: undefined, label: 'Everyone' },
  ...TRACKS.map((track) => ({ value: track, label: trackMeta[track].label })),
]

function GraduatesPage() {
  const graduates = Route.useLoaderData()
  const { track, q } = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  const reducedMotion = useReducedMotion()

  // debounce typing into the URL (which drives the loader)
  const [query, setQuery] = useState(q ?? '')
  const first = useRef(true)
  useEffect(() => {
    setQuery(q ?? '')
  }, [q])
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    const trimmed = query.trim()
    if (trimmed === (q ?? '')) return
    const timer = setTimeout(() => {
      void navigate({
        search: (prev) => ({ ...prev, q: trimmed || undefined }),
        replace: true,
      })
    }, 250)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query])

  return (
    <div className="mx-auto max-w-6xl px-6 pt-32 pb-16">
      <p className="mb-3 text-sm font-semibold tracking-[0.22em] text-crimson uppercase">
        The directory
      </p>
      <SplitHeadline className="font-display text-5xl font-semibold text-balance sm:text-6xl">
        {graduates.length > 0 ? (
          <>
            {graduates.length} {graduates.length === 1 ? 'name' : 'names'} worth{' '}
            <span className="text-foil">remembering</span>.
          </>
        ) : (
          <>
            Names worth <span className="text-foil">remembering</span>.
          </>
        )}
      </SplitHeadline>

      <div className="mt-10 flex flex-wrap items-center gap-3">
        <div className="relative">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search graduates…"
            className="w-64 pl-9"
            aria-label="Search graduates"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {filterChips.map((chip) => (
            <button
              key={chip.label}
              type="button"
              onClick={() =>
                void navigate({
                  search: (prev) => ({ ...prev, track: chip.value }),
                  replace: true,
                })
              }
              className={cn(
                'rounded-full border border-border px-4 py-1.5 text-sm font-medium transition-colors',
                track === chip.value
                  ? 'facet-crimson border-transparent shadow-md'
                  : 'text-ink-muted hover:bg-surface-sunken hover:text-ink',
              )}
            >
              {chip.label}
            </button>
          ))}
        </div>
      </div>

      <ul className="mt-12 grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
        <AnimatePresence mode="popLayout">
          {graduates.map((graduate, i) => (
            <motion.li
              key={graduate.slug}
              initial={reducedMotion ? false : { opacity: 0, scale: 0.94, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94 }}
              transition={{ duration: 0.28, delay: Math.min(i * 0.015, 0.22), ease: 'easeOut' }}
            >
              <Link
                to="/graduate/$slug"
                params={{ slug: graduate.slug ?? '' }}
                className="group glass flex h-full flex-col items-center gap-3 rounded-2xl p-6 text-center transition-shadow hover:shadow-[0_0_40px_-8px_var(--glow)]"
              >
                <AvatarFrame
                  src={graduate.photoUrl}
                  alt={graduate.name}
                  className="size-24 transition-transform duration-300 group-hover:scale-105"
                />
                <span className="font-display text-lg leading-tight font-semibold">
                  {graduate.name}
                </span>
                {graduate.track ? <TrackChip track={graduate.track} className="text-xs" /> : null}
                {graduate.badgeCount > 0 ? (
                  <span className="text-xs font-medium text-gold-strong dark:text-gold">
                    🏅 {graduate.badgeCount} badge{graduate.badgeCount > 1 ? 's' : ''}
                  </span>
                ) : null}
              </Link>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>

      {graduates.length === 0 ? (
        <p className="mt-16 text-center text-ink-muted">
          {q || track ? (
            <>
              No graduates match “{q ?? ''}”{track ? ` in ${trackMeta[track].label}` : ''}. Try
              another search.
            </>
          ) : (
            'The graduate directory is getting ready — check back soon.'
          )}
        </p>
      ) : null}
    </div>
  )
}
