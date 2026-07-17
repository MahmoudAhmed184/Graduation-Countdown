import { createFileRoute, redirect } from '@tanstack/react-router'

export const Route = createFileRoute('/instructor')({
  beforeLoad: ({ context }) => {
    if (!context.session) throw redirect({ to: '/login' })
    const { role } = context.session.user
    if (role !== 'instructor' && role !== 'admin') throw redirect({ to: '/dashboard' })
  },
  component: InstructorPage,
})

function InstructorPage() {
  const { session } = Route.useRouteContext()
  if (!session) return null

  return (
    <div className="mx-auto max-w-4xl px-6 pt-32 pb-16">
      <p className="mb-3 text-sm font-semibold tracking-[0.22em] text-crimson uppercase">
        Instructor
      </p>
      <h1 className="font-display text-5xl font-semibold text-balance sm:text-6xl">
        Your <span className="text-foil">cohort</span>.
      </h1>
      <p className="mt-4 max-w-prose text-lg text-ink-muted">
        Feedback and badge-awarding tools for your track arrive in the instructor phase.
      </p>
    </div>
  )
}
