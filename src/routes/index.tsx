import { useEffect, useMemo } from 'react'
import { Link, createFileRoute } from '@tanstack/react-router'
import { ChevronDown } from 'lucide-react'

import { RevealMessage } from '#/components/celebration/RevealMessage.tsx'
import { Countdown } from '#/components/countdown/Countdown.tsx'
import { JourneySection } from '#/components/landing/JourneySection.tsx'
import { MarqueeBand } from '#/components/landing/MarqueeBand.tsx'
import { TracksSection } from '#/components/landing/TracksSection.tsx'
import { SplitHeadline } from '#/components/shared/SplitHeadline.tsx'
import { HeroCanvas } from '#/components/three/HeroCanvas.tsx'
import { HeroPoster } from '#/components/three/HeroPoster.tsx'
import { useCelebration } from '#/lib/celebration/useCelebration.ts'
import { getCountdownTarget } from '#/lib/countdown/get-target.ts'
import { startAmbient, stopAmbient, useSoundStore } from '#/lib/sound/sound.ts'
import { getLandingStats } from '#/server/public.ts'

export const Route = createFileRoute('/')({
  validateSearch: (search: Record<string, unknown>): { target?: string; celebrate?: boolean } => ({
    target: typeof search.target === 'string' ? search.target : undefined,
    celebrate:
      search.celebrate === true ||
      search.celebrate === 1 ||
      search.celebrate === 'true' ||
      search.celebrate === '1'
        ? true
        : undefined,
  }),
  loaderDeps: ({ search }) => ({ target: search.target }),
  loader: async ({ deps }) => {
    const [data, stats] = await Promise.all([getCountdownTarget(), getLandingStats()])
    return { ...data, stats, override: import.meta.env.DEV ? deps.target : undefined }
  },
  component: LandingPage,
})

/** dev-only countdown override: `?target=now+10s` or any ISO date */
function parseTargetOverride(override: string | undefined, serverNow: number): number | null {
  if (!override) return null
  // URL decoding turns `+` into a space in query strings
  const relative = /^now[+ ](\d+)s$/.exec(override)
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
  const { targetIso, serverNow, intakeName, welcomeMessage, override, stats } =
    Route.useLoaderData()
  const { celebrate: celebrateParam } = Route.useSearch()
  const targetMs = useMemo(
    () => parseTargetOverride(override, serverNow) ?? Date.parse(targetIso),
    [override, serverNow, targetIso],
  )
  const { status, revealed, celebrate } = useCelebration()

  // ambient bed plays on the landing page only, and only while unmuted
  const soundEnabled = useSoundStore((s) => s.enabled)
  useEffect(() => {
    if (soundEnabled) startAmbient()
    return () => stopAmbient()
  }, [soundEnabled])

  // dev shortcut: /?celebrate=1 arms the full sequence right after hydration
  useEffect(() => {
    if (import.meta.env.DEV && celebrateParam) {
      const timer = setTimeout(celebrate, 1200)
      return () => clearTimeout(timer)
    }
  }, [celebrateParam, celebrate])

  return (
    <>
      <section className="relative isolate flex min-h-screen flex-col overflow-hidden">
        <HeroPoster />
        <HeroCanvas />

      <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center gap-6 px-6 pt-28 pb-10 text-center">
        <span className="glass inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-medium text-ink-muted">
          <span className="size-1.5 rounded-full bg-gold" aria-hidden />
          {intakeName}
        </span>

        {status === 'done' ? (
          <RevealMessage intakeName={intakeName} />
        ) : (
          <>
            <div data-hero-chrome>
              <SplitHeadline className="font-display text-5xl leading-[1.05] font-semibold text-balance sm:text-6xl md:text-7xl">
                One last countdown before <span className="text-foil">the cap toss</span>.
              </SplitHeadline>
              <p className="mx-auto mt-8 max-w-2xl text-lg text-pretty text-ink-muted">
                {welcomeMessage}
              </p>
            </div>

            <div className="relative flex w-full flex-col items-center gap-8">
              <Countdown targetMs={targetMs} serverNow={serverNow} onComplete={celebrate} />

              <p data-hero-chrome className="text-sm text-ink-muted">
                {ceremonyDateFormat.format(targetMs)} · Cairo
              </p>

              <div data-hero-chrome className="flex flex-wrap items-center justify-center gap-4">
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

              {revealed ? (
                <div className="absolute inset-x-0 top-0 flex justify-center">
                  <RevealMessage intakeName={intakeName} />
                </div>
              ) : null}
            </div>
          </>
        )}
      </div>

        <div className="flex justify-center pb-6">
          <ChevronDown className="size-6 animate-bounce text-ink-muted" aria-hidden />
        </div>
      </section>

      <JourneySection />
      <TracksSection trackCounts={stats.trackCounts} />
      <MarqueeBand marquee={stats.marquee} />
    </>
  )
}
