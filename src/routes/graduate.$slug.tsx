import { Link, createFileRoute, notFound } from '@tanstack/react-router'
import { ExternalLink, Link as LinkIcon, Quote } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { toast } from 'sonner'

import { CelebrateButton } from '#/components/celebration/CelebrateButton.tsx'
import { AvatarFrame } from '#/components/shared/AvatarFrame.tsx'
import { BadgeChip, TrackChip } from '#/components/shared/BadgeChip.tsx'
import { SectionReveal } from '#/components/shared/SectionReveal.tsx'
import { SplitHeadline } from '#/components/shared/SplitHeadline.tsx'
import { getGraduateBySlug, getSiteOrigin } from '#/server/public.ts'

export const Route = createFileRoute('/graduate/$slug')({
  loader: async ({ params }) => {
    const [graduate, origin] = await Promise.all([
      getGraduateBySlug({ data: { slug: params.slug } }),
      getSiteOrigin(),
    ])
    if (!graduate) throw notFound()
    return { graduate, origin }
  },
  head: ({ loaderData, params }) => {
    if (!loaderData) return {}
    const { graduate, origin } = loaderData
    // Personalized share image — absolute URL so scrapers can resolve it.
    const ogImage = `${origin}/api/og/${params.slug}`
    const pageUrl = `${origin}/graduate/${params.slug}`
    const title = `${graduate.name} — ITI Class of 2026`
    const description = graduate.bio ?? `${graduate.name}'s graduation card, ITI Class of 2026.`
    return {
      meta: [
        { title },
        { name: 'description', content: description },
        { property: 'og:title', content: title },
        { property: 'og:description', content: graduate.bio ?? 'A graduate of the ITI Class of 2026.' },
        { property: 'og:type', content: 'profile' },
        { property: 'og:url', content: pageUrl },
        { property: 'og:image', content: ogImage },
        { property: 'og:image:width', content: '1200' },
        { property: 'og:image:height', content: '630' },
        { property: 'og:image:type', content: 'image/png' },
        { name: 'twitter:card', content: 'summary_large_image' },
        { name: 'twitter:image', content: ogImage },
      ],
    }
  },
  component: GraduateCardPage,
})

function LinkedInIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className={className}>
      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
    </svg>
  )
}

function XIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className={className}>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  )
}

function ShareRow({ name }: { name: string }) {
  const share = (build: (url: string) => string) => {
    window.open(build(encodeURIComponent(window.location.href)), '_blank', 'noopener,noreferrer,width=640,height=480')
  }
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      toast.success('Link copied to clipboard')
    } catch {
      toast.error('Could not copy link')
    }
  }
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        aria-label="Share on LinkedIn"
        onClick={() => share((url) => `https://www.linkedin.com/sharing/share-offsite/?url=${url}`)}
        className="grid size-10 place-items-center rounded-full border border-border text-ink-muted transition-colors hover:bg-surface-sunken hover:text-ink"
      >
        <LinkedInIcon className="size-4" />
      </button>
      <button
        type="button"
        aria-label="Share on X"
        onClick={() =>
          share(
            (url) =>
              `https://twitter.com/intent/tweet?url=${url}&text=${encodeURIComponent(`${name} just graduated from ITI — Class of 2026! 🎓`)}`,
          )
        }
        className="grid size-10 place-items-center rounded-full border border-border text-ink-muted transition-colors hover:bg-surface-sunken hover:text-ink"
      >
        <XIcon className="size-3.5" />
      </button>
      <button
        type="button"
        aria-label="Copy link"
        onClick={() => void copyLink()}
        className="grid size-10 place-items-center rounded-full border border-border text-ink-muted transition-colors hover:bg-surface-sunken hover:text-ink"
      >
        <LinkIcon className="size-4" />
      </button>
    </div>
  )
}

function GraduateCardPage() {
  const { graduate } = Route.useLoaderData()
  const reducedMotion = useReducedMotion()
  const feedback = graduate.feedbackReceived[0]

  return (
    <div className="mx-auto max-w-4xl px-6 pt-32 pb-20">
      {/* profile hero */}
      <div className="glass relative flex flex-col items-center gap-6 overflow-hidden rounded-3xl p-10 text-center sm:flex-row sm:items-start sm:gap-10 sm:text-left">
        <div className="diamond-band pointer-events-none absolute inset-0 opacity-60" aria-hidden />
        <AvatarFrame src={graduate.photoUrl} alt={graduate.name} className="relative size-36 shrink-0 sm:size-44" />
        <div className="relative flex flex-1 flex-col items-center gap-3 sm:items-start">
          <SplitHeadline className="font-display text-4xl font-semibold text-balance sm:text-5xl">
            {graduate.name}
          </SplitHeadline>
          {graduate.track ? <TrackChip track={graduate.track} /> : null}
          {graduate.bio ? (
            <p className="text-lg text-pretty text-ink-muted italic">“{graduate.bio}”</p>
          ) : null}
          <div className="mt-2 flex flex-wrap items-center gap-4">
            <CelebrateButton />
            <ShareRow name={graduate.name} />
          </div>
        </div>
      </div>

      {/* badges */}
      {graduate.badges.length > 0 ? (
        <SectionReveal className="mt-12">
          <h2 className="font-display text-2xl font-semibold">Achievements</h2>
          <div className="mt-4 flex flex-wrap gap-3" style={{ perspective: 600 }}>
            {graduate.badges.map((award, i) => (
              <motion.span
                key={award.id}
                initial={reducedMotion ? false : { opacity: 0, rotateY: -85 }}
                whileInView={{ opacity: 1, rotateY: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.09, ease: 'easeOut' }}
              >
                <BadgeChip icon={award.badgeType.icon} label={award.badgeType.name} />
              </motion.span>
            ))}
          </div>
        </SectionReveal>
      ) : null}

      {/* project */}
      {graduate.project ? (
        <SectionReveal className="mt-12">
          <h2 className="font-display text-2xl font-semibold">Capstone project</h2>
          <div className="glass mt-4 rounded-2xl p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-display text-foil text-3xl font-semibold">
                {graduate.project.title}
              </h3>
              {graduate.project.link ? (
                <a
                  href={graduate.project.link}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-crimson hover:underline"
                >
                  View project <ExternalLink className="size-3.5" />
                </a>
              ) : null}
            </div>
            <p className="mt-3 text-ink-muted">{graduate.project.description}</p>
          </div>
        </SectionReveal>
      ) : null}

      {/* instructor testimonial */}
      {feedback ? (
        <SectionReveal className="mt-12">
          <h2 className="font-display text-2xl font-semibold">From the instructor</h2>
          <figure className="relative mt-4 rounded-2xl border border-gold/30 bg-gold/5 p-8">
            <Quote className="absolute -top-4 left-8 size-8 rounded-full bg-surface p-1.5 text-gold" />
            <blockquote className="text-lg leading-relaxed text-pretty">
              {feedback.message}
            </blockquote>
            <motion.div
              className="my-5 h-px origin-left bg-gradient-to-r from-gold to-transparent"
              initial={reducedMotion ? false : { scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.9, ease: 'easeOut' }}
            />
            <figcaption className="flex items-center gap-3">
              {feedback.instructor.photoUrl ? (
                <img
                  src={feedback.instructor.photoUrl}
                  alt=""
                  className="size-10 rounded-full object-cover"
                />
              ) : null}
              <span className="font-semibold">{feedback.instructor.name}</span>
            </figcaption>
          </figure>
        </SectionReveal>
      ) : null}

      {/* wall of love */}
      {graduate.messagesReceived.length > 0 ? (
        <SectionReveal className="mt-12">
          <h2 className="font-display text-2xl font-semibold">Wall of love</h2>
          <div className="mt-6 columns-1 gap-5 sm:columns-2">
            {graduate.messagesReceived.map((message, i) => (
              <motion.div
                key={message.id}
                initial={reducedMotion ? false : { opacity: 0, y: 24, rotate: 0 }}
                whileInView={{ opacity: 1, y: 0, rotate: i % 2 === 0 ? -1 : 1 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.5, delay: Math.min(i * 0.06, 0.4) }}
                className="glass mb-5 break-inside-avoid rounded-2xl p-6"
              >
                <p className="text-pretty">{message.message}</p>
                <div className="mt-4 flex items-center gap-2.5">
                  {message.author.photoUrl ? (
                    <img
                      src={message.author.photoUrl}
                      alt=""
                      className="size-8 rounded-full object-cover"
                    />
                  ) : null}
                  {message.author.slug ? (
                    <Link
                      to="/graduate/$slug"
                      params={{ slug: message.author.slug }}
                      className="text-sm font-semibold text-crimson hover:underline"
                    >
                      {message.author.name}
                    </Link>
                  ) : (
                    <span className="text-sm font-semibold">{message.author.name}</span>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        </SectionReveal>
      ) : null}

      <SectionReveal className="mt-16 text-center">
        <Link to="/graduates" className="text-sm font-semibold text-crimson hover:underline">
          ← Back to all graduates
        </Link>
      </SectionReveal>
    </div>
  )
}
