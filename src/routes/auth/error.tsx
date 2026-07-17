import { Link, createFileRoute } from '@tanstack/react-router'
import { TriangleAlert } from 'lucide-react'

export const Route = createFileRoute('/auth/error')({
  component: AuthErrorPage,
})

function AuthErrorPage() {
  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-32">
      <div className="glass rounded-3xl p-8 text-center sm:p-10">
        <div className="mx-auto mb-6 flex size-14 items-center justify-center rounded-2xl bg-surface-sunken text-crimson">
          <TriangleAlert className="size-6" />
        </div>
        <h1 className="font-display text-3xl font-semibold">That link didn't work</h1>
        <p className="mt-3 text-ink-muted">
          Magic links expire after 15 minutes and can only be used once. This one has expired or was
          already used.
        </p>
        <Link
          to="/login"
          className="facet-crimson mt-8 inline-flex rounded-full px-5 py-2.5 text-sm font-semibold shadow-md transition-transform hover:scale-[1.02] active:scale-95"
        >
          Request a new link
        </Link>
      </div>
    </div>
  )
}
