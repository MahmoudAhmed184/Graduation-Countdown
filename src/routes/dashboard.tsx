import { createFileRoute, redirect } from '@tanstack/react-router'

const roleLabel: Record<string, string> = {
  admin: 'Administrator',
  instructor: 'Instructor',
  student: 'Student',
}

export const Route = createFileRoute('/dashboard')({
  beforeLoad: ({ context }) => {
    if (!context.session) throw redirect({ to: '/login' })
  },
  component: DashboardPage,
})

function DashboardPage() {
  const { session } = Route.useRouteContext()
  // Guard guarantees a session, but keep TS honest.
  if (!session) return null
  const { user } = session

  return (
    <div className="mx-auto max-w-4xl px-6 pt-32 pb-16">
      <p className="mb-3 text-sm font-semibold tracking-[0.22em] text-crimson uppercase">
        Your space
      </p>
      <h1 className="font-display text-5xl font-semibold text-balance sm:text-6xl">
        Welcome back, <span className="text-foil">{user.name.split(' ')[0]}</span>.
      </h1>
      <p className="mt-4 max-w-prose text-lg text-ink-muted">
        Signed in as <span className="text-ink">{roleLabel[user.role] ?? user.role}</span>. Your
        profile, projects, and Wall of Love tools land here in the next phase.
      </p>

      <div className="mt-10 glass rounded-2xl p-6">
        <dl className="grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium tracking-wide text-ink-muted uppercase">Email</dt>
            <dd className="mt-1 text-ink">{user.email}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium tracking-wide text-ink-muted uppercase">Role</dt>
            <dd className="mt-1 text-ink">{roleLabel[user.role] ?? user.role}</dd>
          </div>
          {user.track ? (
            <div>
              <dt className="text-xs font-medium tracking-wide text-ink-muted uppercase">Track</dt>
              <dd className="mt-1 text-ink">{user.track}</dd>
            </div>
          ) : null}
        </dl>
      </div>
    </div>
  )
}
