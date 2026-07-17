import { createFileRoute, redirect } from '@tanstack/react-router'

export const Route = createFileRoute('/admin')({
  beforeLoad: ({ context }) => {
    if (!context.session) throw redirect({ to: '/login' })
    if (context.session.user.role !== 'admin') throw redirect({ to: '/dashboard' })
  },
  component: AdminPage,
})

function AdminPage() {
  const { session } = Route.useRouteContext()
  if (!session) return null

  return (
    <div className="mx-auto max-w-4xl px-6 pt-32 pb-16">
      <p className="mb-3 text-sm font-semibold tracking-[0.22em] text-crimson uppercase">Admin</p>
      <h1 className="font-display text-5xl font-semibold text-balance sm:text-6xl">
        Run the <span className="text-foil">show</span>.
      </h1>
      <p className="mt-4 max-w-prose text-lg text-ink-muted">
        User management, CSV import, invitations, badge types, and site settings arrive in the admin
        phase.
      </p>
    </div>
  )
}
