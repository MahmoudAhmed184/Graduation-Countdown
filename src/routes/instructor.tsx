import { useMemo, useState } from 'react'
import { Link, createFileRoute, redirect, useRouter } from '@tanstack/react-router'
import { ChevronDown, Loader2, Save, Search, Trash2 } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { toast } from 'sonner'

import { AvatarFrame } from '#/components/shared/AvatarFrame.tsx'
import { BadgeChip, trackMeta } from '#/components/shared/BadgeChip.tsx'
import type { Track } from '#/components/shared/BadgeChip.tsx'
import { Textarea } from '#/components/ui/textarea.tsx'
import { cn } from '#/lib/utils.ts'
import {
  awardBadge,
  deleteMyFeedback,
  getBadgeTypes,
  getMyTrackStudents,
  revokeBadge,
  upsertFeedback,
} from '#/server/instructor.ts'

function errText(e: unknown) {
  const raw = e instanceof Error ? e.message : String(e)
  return raw.replace(/^(VALIDATION|FORBIDDEN|UNAUTHORIZED):\s*/, '')
}

type StudentRow = Awaited<ReturnType<typeof getMyTrackStudents>>[number]
type BadgeType = Awaited<ReturnType<typeof getBadgeTypes>>[number]

export const Route = createFileRoute('/instructor')({
  beforeLoad: ({ context }) => {
    if (!context.session) throw redirect({ to: '/login' })
    const { role } = context.session.user
    if (role !== 'instructor' && role !== 'admin') throw redirect({ to: '/dashboard' })
  },
  loader: async () => {
    const [students, badges] = await Promise.all([getMyTrackStudents(), getBadgeTypes()])
    return { students, badges }
  },
  component: InstructorPage,
})

const TRACK_LABEL: Record<Track, string> = {
  open_source: trackMeta.open_source.label,
  pd_bi: trackMeta.pd_bi.label,
  ui_ux: trackMeta.ui_ux.label,
}

function InstructorPage() {
  const { session } = Route.useRouteContext()
  const { students, badges } = Route.useLoaderData()
  const reducedMotion = useReducedMotion()

  const [query, setQuery] = useState('')
  const [openSlug, setOpenSlug] = useState<string | null>(null)
  const [trackFilter, setTrackFilter] = useState<Track | 'all'>('all')

  const isAdmin = session?.user.role === 'admin'

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return students.filter((s) => {
      if (isAdmin && trackFilter !== 'all' && s.track !== trackFilter) return false
      if (q && !s.name.toLowerCase().includes(q)) return false
      return true
    })
  }, [students, query, trackFilter, isAdmin])

  if (!session) return null
  const me = session.user
  const trackName = me.track ? TRACK_LABEL[me.track] : 'the whole cohort'

  return (
    <div className="mx-auto max-w-4xl px-6 pt-32 pb-16">
      <p className="mb-3 text-sm font-semibold tracking-[0.22em] text-crimson uppercase">
        The track
      </p>
      <h1 className="font-display text-5xl font-semibold text-balance sm:text-6xl">
        Your students,{' '}
        <span className="text-foil">{isAdmin ? 'every track' : trackName}</span>.
      </h1>
      <p className="mt-4 max-w-prose text-lg text-ink-muted">
        Write the testimonial that headlines each graduation card, and award the badges that
        recognize outstanding work. {students.length} student{students.length === 1 ? '' : 's'}.
      </p>

      {/* controls */}
      <div className="mt-8 flex flex-col gap-4">
        <div className="relative">
          <Search className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search your students by name…"
            className="h-11 w-full rounded-full border border-input bg-transparent pr-4 pl-10 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 md:text-sm dark:bg-input/30"
          />
        </div>

        {isAdmin ? (
          <div className="flex flex-wrap gap-2">
            {(['all', 'open_source', 'pd_bi', 'ui_ux'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTrackFilter(t)}
                className={cn(
                  'rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors',
                  trackFilter === t
                    ? 'facet-crimson shadow-sm'
                    : 'border border-border text-ink-muted hover:text-ink',
                )}
              >
                {t === 'all' ? 'Everyone' : TRACK_LABEL[t]}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {/* list */}
      <div className="mt-8 grid gap-3">
        {filtered.length === 0 ? (
          <p className="rounded-2xl border border-border py-12 text-center text-ink-muted">
            No students match “{query}”.
          </p>
        ) : (
          filtered.map((student, i) => (
            <StudentCard
              key={student.id}
              student={student}
              badges={badges}
              showTrack={isAdmin}
              open={openSlug === student.slug}
              onToggle={() =>
                setOpenSlug((cur) => (cur === student.slug ? null : student.slug))
              }
              index={i}
              reducedMotion={!!reducedMotion}
            />
          ))
        )}
      </div>
    </div>
  )
}

function StudentCard({
  student,
  badges,
  showTrack,
  open,
  onToggle,
  index,
  reducedMotion,
}: {
  student: StudentRow
  badges: BadgeType[]
  showTrack: boolean
  open: boolean
  onToggle: () => void
  index: number
  reducedMotion: boolean
}) {
  return (
    <motion.div
      layout={!reducedMotion}
      initial={reducedMotion ? false : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: Math.min(index * 0.04, 0.3), ease: 'easeOut' }}
      className="glass overflow-hidden rounded-2xl"
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full items-center gap-4 p-4 text-left transition-colors hover:bg-surface-sunken/40 sm:p-5"
      >
        <AvatarFrame src={student.photoUrl} alt={student.name} className="size-14 shrink-0" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-display text-lg font-semibold">{student.name}</span>
            {showTrack && student.track ? (
              <span className="text-xs font-medium text-ink-muted">
                {trackMeta[student.track].label}
              </span>
            ) : null}
            {student.myFeedback ? (
              <span className="rounded-full bg-gold/10 px-2 py-0.5 text-[11px] font-medium text-gold-strong dark:text-gold">
                Feedback written
              </span>
            ) : null}
          </div>
          {student.badges.length > 0 ? (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {student.badges.map((b) => (
                <BadgeChip key={b.id} icon={b.icon} label={b.name} className="px-2 py-0.5 text-xs" />
              ))}
            </div>
          ) : (
            <p className="mt-1 text-xs text-ink-muted">No badges yet.</p>
          )}
        </div>
        <ChevronDown
          className={cn(
            'size-5 shrink-0 text-ink-muted transition-transform',
            open && 'rotate-180',
          )}
        />
      </button>

      <AnimatePresence initial={false}>
        {open ? (
          <motion.div
            key="detail"
            initial={reducedMotion ? false : { height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
            transition={{ duration: 0.28, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            <div className="grid gap-6 border-t border-border/60 p-4 sm:p-6">
              <FeedbackEditor student={student} />
              <BadgesManager student={student} badges={badges} />
              <Link
                to="/graduate/$slug"
                params={{ slug: student.slug ?? '' }}
                className="text-sm font-semibold text-crimson hover:underline"
              >
                View {student.name.split(' ')[0]}’s public card →
              </Link>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </motion.div>
  )
}

function FeedbackEditor({ student }: { student: StudentRow }) {
  const router = useRouter()
  const [message, setMessage] = useState(student.myFeedback ?? '')
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const tooShort = message.trim().length > 0 && message.trim().length < 10
  const tooLong = message.length > 1000

  async function onSave() {
    setSaving(true)
    try {
      await upsertFeedback({ data: { studentSlug: student.slug ?? '', message } })
      await router.invalidate()
      toast.success('Feedback saved')
    } catch (err) {
      toast.error(errText(err))
    } finally {
      setSaving(false)
    }
  }

  async function onDelete() {
    setDeleting(true)
    try {
      await deleteMyFeedback({ data: { studentSlug: student.slug ?? '' } })
      setMessage('')
      await router.invalidate()
      toast.success('Feedback removed')
    } catch (err) {
      toast.error(errText(err))
    } finally {
      setDeleting(false)
    }
  }

  return (
    <section>
      <div className="flex items-center justify-between gap-4">
        <h3 className="font-display text-base font-semibold">Instructor feedback</h3>
        <span
          className={cn(
            'text-xs tabular-nums',
            tooShort || tooLong ? 'text-destructive' : 'text-ink-muted',
          )}
        >
          {message.trim().length}/1000
        </span>
      </div>
      <p className="mt-1 text-xs text-ink-muted">
        This appears as the testimonial on their graduation card.
      </p>
      <Textarea
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        maxLength={1000}
        rows={4}
        placeholder="Write a personal note about their growth, their work, their character…"
        className="mt-3"
      />
      <div className="mt-3 flex flex-wrap items-center justify-end gap-3">
        {student.myFeedback ? (
          <button
            type="button"
            onClick={onDelete}
            disabled={deleting || saving}
            className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2 text-sm font-semibold text-ink-muted transition-colors hover:border-destructive/50 hover:text-destructive disabled:pointer-events-none disabled:opacity-60"
          >
            {deleting ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
            Delete
          </button>
        ) : null}
        <button
          type="button"
          onClick={onSave}
          disabled={saving || deleting || tooShort || tooLong || message.trim().length < 10}
          className="facet-gold inline-flex items-center gap-2 rounded-xl px-5 py-2 text-sm font-semibold shadow-md transition-transform hover:scale-[1.03] active:scale-95 disabled:pointer-events-none disabled:opacity-60"
        >
          {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
          Save feedback
        </button>
      </div>
    </section>
  )
}

function BadgesManager({ student, badges }: { student: StudentRow; badges: BadgeType[] }) {
  const router = useRouter()
  const [pending, setPending] = useState<string | null>(null)
  const awarded = new Set(student.badges.map((b) => b.badgeTypeId))

  async function onToggle(badge: BadgeType) {
    const has = awarded.has(badge.id)
    setPending(badge.id)
    try {
      if (has) {
        await revokeBadge({ data: { studentSlug: student.slug ?? '', badgeTypeId: badge.id } })
        toast.success(`Revoked “${badge.name}”`)
      } else {
        await awardBadge({ data: { studentSlug: student.slug ?? '', badgeTypeId: badge.id } })
        toast.success(`Awarded “${badge.name}” ${badge.icon}`)
      }
      await router.invalidate()
    } catch (err) {
      toast.error(errText(err))
    } finally {
      setPending(null)
    }
  }

  return (
    <section>
      <h3 className="font-display text-base font-semibold">Badges</h3>
      <p className="mt-1 text-xs text-ink-muted">
        Tap to award; tap a filled badge to revoke it.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {badges.map((badge) => {
          const has = awarded.has(badge.id)
          const busy = pending === badge.id
          return (
            <button
              key={badge.id}
              type="button"
              onClick={() => onToggle(badge)}
              disabled={busy}
              title={badge.description}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors disabled:opacity-60',
                has
                  ? 'border-gold/50 bg-gold/15 text-gold-strong dark:text-gold'
                  : 'border-border text-ink-muted hover:border-gold/40 hover:text-ink',
              )}
            >
              {busy ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <span aria-hidden>{badge.icon}</span>
              )}
              {badge.name}
            </button>
          )
        })}
      </div>
    </section>
  )
}
