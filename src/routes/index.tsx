import { useMemo, useState } from 'react'
import { Link, createFileRoute } from '@tanstack/react-router'
import { ChevronDown } from 'lucide-react'

import { Countdown } from '#/components/countdown/Countdown.tsx'
import { SplitHeadline } from '#/components/shared/SplitHeadline.tsx'
import { HeroCanvas } from '#/components/three/HeroCanvas.tsx'
import { HeroPoster } from '#/components/three/HeroPoster.tsx'
import { getCountdownTarget } from '#/lib/countdown/get-target.server.ts'

export const Route = createFileRoute('/')({
  validateSearch: (search: Record<string, unknown>): { target?: string } => ({
    target: typeof search.target === 'string' ? search.target : undefined,
  }),
  loaderDeps: ({ search }) => ({ target: search.target }),
  loader: async ({ deps }) => {
    const data = await getCountdownTarget()
    return { ...data, override: import.meta.env.DEV ? deps.target : undefined }
  },
  component: LandingPage,
})

/** dev-only countdown override: `?target=now+10s` or any ISO date */
function parseTargetOverride(override: string | undefined, serverNow: number): number | null {
  if (!override) return null
  const relative = /^now\+(\d+)s$/.exec(override)
  if (relative) return serverNow + Number(relative[1]) * 1000
  const parsed = Date.parse(override)
  return Number.isNaN(parsed) ? null : parsed
}

const ceremonyDateFormat = new Intl.DateTimeFormat('en', {
  dateStyle: 'long',
  timeStyle: 'short',
  timeZone: 'Africa/Cairo',
})

function LandingPage() {
  const { targetIso, serverNow, intakeName, welcomeMessage, override } = Route.useLoaderData()
  const targetMs = useMemo(
    () => parseTargetOverride(override, serverNow) ?? Date.parse(targetIso),
    [override, serverNow, targetIso],
  )
  const [celebrated, setCelebrated] = useState(false)

  return (
    <section className="relative flex min-h-screen flex-col overflow-hidden">
      <HeroPoster />
      <HeroCanvas />

      <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center gap-8 px-6 pt-36 pb-16 text-center">
        <span className="glass inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-medium text-ink-muted">
          <span className="size-1.5 rounded-full bg-gold" aria-hidden />
          {intakeName}
        </span>

        <SplitHeadline className="font-display text-5xl leading-[1.05] font-semibold text-balance sm:text-6xl md:text-7xl">
          One last countdown before <span className="text-foil">the cap toss</span>.
        </SplitHeadline>

        <p className="max-w-2xl text-lg text-pretty text-ink-muted">{welcomeMessage}</p>

        {celebrated ? (
          <div className="glass rounded-3xl px-10 py-8">
            <p className="font-display text-foil text-4xl font-semibold sm:text-5xl">
              We made it. 🎓
            </p>
            <p className="mt-3 text-ink-muted">
              The Class of 2026 is officially graduated — the full celebration lands with the next
              phase.
            </p>
          </div>
        ) : (
          <Countdown
            targetMs={targetMs}
            serverNow={serverNow}
            onComplete={() => setCelebrated(true)}
          />
        )}

        <p className="text-sm text-ink-muted">
          {ceremonyDateFormat.format(targetMs)} · Cairo
        </p>

        <div className="flex flex-wrap items-center justify-center gap-4">
          <Link
            to="/graduates"
            className="facet-gold rounded-xl px-7 py-3 font-semibold shadow-lg transition-transform hover:scale-[1.03] active:scale-95"
          >
            Meet the Graduates
          </Link>
          <Link
            to="/memories"
            className="glass rounded-xl px-7 py-3 font-semibold text-ink transition-transform hover:scale-[1.03] active:scale-95"
          >
            Relive the Memories
          </Link>
        </div>
      </div>

      <div className="flex justify-center pb-8">
        <ChevronDown className="size-6 animate-bounce text-ink-muted" aria-hidden />
      </div>
    </section>
  )
}
