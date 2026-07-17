import { CalendarClock, GraduationCap, Heart, Image as ImageIcon, MessageSquareQuote, Settings2, UserCog, Users } from 'lucide-react'

import type { getAdminOverview } from '#/server/admin.ts'

type Overview = Awaited<ReturnType<typeof getAdminOverview>>

function daysUntil(iso: string): number {
  const ms = new Date(iso).getTime() - Date.now()
  return Math.max(0, Math.ceil(ms / 86_400_000))
}

function StatTile({
  icon,
  label,
  value,
  hint,
}: {
  icon: React.ReactNode
  label: string
  value: string
  hint?: string
}) {
  return (
    <div className="glass rounded-2xl p-5">
      <div className="flex items-center gap-2 text-ink-muted">
        <span className="text-crimson">{icon}</span>
        <span className="text-xs font-semibold tracking-wide uppercase">{label}</span>
      </div>
      <p className="font-display mt-3 text-4xl font-semibold tabular-nums">{value}</p>
      {hint ? <p className="mt-1 text-sm text-ink-muted">{hint}</p> : null}
    </div>
  )
}

export function OverviewTab({
  overview,
  onNavigate,
}: {
  overview: Overview
  onNavigate: (tab: string) => void
}) {
  const c = overview.counts
  const coverage = Math.round(c.feedbackCoverage * 100)
  const days = daysUntil(overview.settings.graduationDate)

  return (
    <div className="mt-8 space-y-8">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatTile
          icon={<GraduationCap className="size-4" />}
          label="Total graduates"
          value={String(c.activeStudents)}
          hint={`${c.students} on record · ${c.inactiveStudents} inactive`}
        />
        <StatTile
          icon={<Users className="size-4" />}
          label="Active / inactive"
          value={`${c.activeStudents} / ${c.inactiveStudents}`}
          hint="Across all students"
        />
        <StatTile
          icon={<MessageSquareQuote className="size-4" />}
          label="Feedback coverage"
          value={`${coverage}%`}
          hint={`${c.studentsWithFeedback} of ${c.activeStudents} have a testimonial`}
        />
        <StatTile
          icon={<Heart className="size-4" />}
          label="Wall messages"
          value={String(c.wallCount)}
        />
        <StatTile
          icon={<ImageIcon className="size-4" />}
          label="Memories"
          value={String(c.memoriesCount)}
        />
        <StatTile
          icon={<CalendarClock className="size-4" />}
          label="Days to ceremony"
          value={String(days)}
          hint="Drives the public countdown"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => onNavigate('users')}
          className="glass flex items-center gap-3 rounded-2xl p-5 text-left transition-colors hover:bg-surface-sunken/40"
        >
          <UserCog className="size-5 shrink-0 text-crimson" />
          <span>
            <span className="font-display block font-semibold">Manage users</span>
            <span className="text-sm text-ink-muted">
              {c.students} students · {c.instructors} instructors · {c.admins} admins
            </span>
          </span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('badges')}
          className="glass flex items-center gap-3 rounded-2xl p-5 text-left transition-colors hover:bg-surface-sunken/40"
        >
          <GraduationCap className="size-5 shrink-0 text-crimson" />
          <span>
            <span className="font-display block font-semibold">Badge types</span>
            <span className="text-sm text-ink-muted">{c.badgeTypeCount} defined</span>
          </span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('settings')}
          className="glass flex items-center gap-3 rounded-2xl p-5 text-left transition-colors hover:bg-surface-sunken/40"
        >
          <Settings2 className="size-5 shrink-0 text-crimson" />
          <span>
            <span className="font-display block font-semibold">Site settings</span>
            <span className="text-sm text-ink-muted">{overview.settings.intakeName}</span>
          </span>
        </button>
      </div>
    </div>
  )
}
