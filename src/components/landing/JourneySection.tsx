import { useRef } from 'react'
import { useGSAP } from '@gsap/react'

import { SplitHeadline } from '#/components/shared/SplitHeadline.tsx'
import { gsap } from '#/lib/gsap.ts'

const milestones = [
  {
    date: 'November 2025',
    title: 'Day One',
    text: '110 strangers walk into three labs. Nobody knows anybody yet. Everyone pretends to understand the schedule.',
  },
  {
    date: 'Winter',
    title: 'The Grind',
    text: 'Lectures, labs, deadlines. The first all-nighters. The corridor quietly becomes a second classroom.',
  },
  {
    date: 'Spring',
    title: 'Crunch Time',
    text: 'Graduation projects kick off. Whiteboards fill up, merge conflicts multiply, friendships solidify.',
  },
  {
    date: 'July 2026',
    title: 'Demo Day',
    text: 'We shipped. Real products, real users, real applause — and instructors finally letting the pride show.',
  },
  {
    date: 'August 30',
    title: 'The Cap Toss',
    text: 'One stage, three tracks, 110 graduates. The night we celebrate everything we became.',
  },
] as const

/**
 * "The Journey" — on desktop the section pins and the milestone cards scrub
 * horizontally with scroll; on mobile (and reduced motion) it's a plain
 * vertical stack.
 */
export function JourneySection() {
  const sectionRef = useRef<HTMLElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const section = sectionRef.current
      const track = trackRef.current
      if (!section || !track) return

      const mm = gsap.matchMedia()
      mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
        const distance = () => track.scrollWidth - section.clientWidth
        gsap.to(track, {
          x: () => -distance(),
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top top',
            end: () => `+=${distance()}`,
            scrub: 1,
            pin: true,
            invalidateOnRefresh: true,
          },
        })
      })
      return () => mm.revert()
    },
    { scope: sectionRef },
  )

  return (
    <section ref={sectionRef} className="overflow-hidden py-24 lg:min-h-screen lg:py-32">
      <div className="mx-auto mb-14 max-w-5xl px-6">
        <p className="mb-3 text-sm font-semibold tracking-[0.22em] text-crimson uppercase">
          The journey
        </p>
        <SplitHeadline
          as="h2"
          className="font-display text-4xl font-semibold text-balance sm:text-5xl"
        >
          Nine months in five acts.
        </SplitHeadline>
      </div>

      <div ref={trackRef} className="flex flex-col gap-6 px-6 lg:w-max lg:flex-row lg:gap-10 lg:pr-[40vw] lg:pl-[max(1.5rem,calc((100vw-64rem)/2))]">
        {milestones.map((milestone, i) => (
          <article
            key={milestone.title}
            className="glass relative flex flex-col gap-3 rounded-2xl p-8 lg:w-[26rem] lg:shrink-0"
          >
            <span className="font-numeric text-foil absolute top-6 right-7 text-4xl font-medium">
              {String(i + 1).padStart(2, '0')}
            </span>
            <p className="text-sm font-semibold tracking-[0.18em] text-gold-strong uppercase dark:text-gold">
              {milestone.date}
            </p>
            <h3 className="font-display text-3xl font-semibold">{milestone.title}</h3>
            <p className="text-ink-muted">{milestone.text}</p>
          </article>
        ))}
      </div>
    </section>
  )
}
