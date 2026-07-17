import { Link } from '@tanstack/react-router'

interface MarqueeGraduate {
  name: string
  slug: string | null
  photoUrl: string | null
}

/** Infinite avatar marquee — pauses on hover, links into graduation cards. */
export function MarqueeBand({ marquee }: { marquee: MarqueeGraduate[] }) {
  if (marquee.length === 0) return null
  const loop = [...marquee, ...marquee]

  return (
    <section className="diamond-band border-y border-border bg-surface-sunken py-16">
      <div className="mx-auto mb-8 flex max-w-5xl flex-wrap items-end justify-between gap-4 px-6">
        <h2 className="font-display text-3xl font-semibold sm:text-4xl">
          The people who <span className="text-foil">made it</span>.
        </h2>
        <Link
          to="/graduates"
          className="facet-gold rounded-xl px-6 py-2.5 font-semibold shadow-lg transition-transform hover:scale-[1.03] active:scale-95"
        >
          Browse all graduates
        </Link>
      </div>

      <div className="group overflow-hidden" style={{ maskImage: 'linear-gradient(to right, transparent, black 8%, black 92%, transparent)' }}>
        <div className="animate-marquee flex w-max gap-5 group-hover:[animation-play-state:paused] motion-reduce:animate-none">
          {loop.map((graduate, i) => (
            <Link
              key={`${graduate.slug}-${i}`}
              to="/graduate/$slug"
              params={{ slug: graduate.slug ?? '' }}
              title={graduate.name}
              className="block shrink-0 transition-transform hover:scale-105"
              tabIndex={i >= marquee.length ? -1 : undefined}
              aria-hidden={i >= marquee.length}
            >
              <img
                src={graduate.photoUrl ?? ''}
                alt={graduate.name}
                loading="lazy"
                className="size-20 rounded-2xl border border-glass-line object-cover"
              />
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}
