import { Link, createFileRoute } from '@tanstack/react-router'
import { TriangleAlert } from 'lucide-react'

export const Route = createFileRoute('/auth/error')({
  validateSearch: (search: Record<string, unknown>) => ({
    error: typeof search.error === 'string' ? search.error : undefined,
  }),
  component: AuthErrorPage,
})

function errorCopy(code: string | undefined): { title: string; body: string } {
  switch (code) {
    case 'signup_disabled':
      return {
        title: 'Account not registered',
        body: 'That Google email is not on the Class of 2026 roster yet. Try the email registered for your profile, or ask an admin to add it.',
      }
    case 'account_not_linked':
    case 'unable_to_link_account':
      return {
        title: 'Could not link Google account',
        body: 'We were unable to connect your Google account to your profile. Please try again or contact an admin.',
      }
    default:
      return {
        title: 'Sign-in did not complete',
        body: 'Google sign-in was cancelled or failed. Please try again with your registered Google account.',
      }
  }
}

function AuthErrorPage() {
  const { error } = Route.useSearch()
  const { title, body } = errorCopy(error)

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-32">
      <div className="glass rounded-3xl p-8 text-center sm:p-10">
        <div className="mx-auto mb-6 flex size-14 items-center justify-center rounded-2xl bg-surface-sunken text-crimson">
          <TriangleAlert className="size-6" />
        </div>
        <h1 className="font-display text-3xl font-semibold">{title}</h1>
        <p className="mt-3 text-ink-muted">{body}</p>
        <Link
          to="/login"
          className="facet-crimson mt-8 inline-flex rounded-full px-5 py-2.5 text-sm font-semibold shadow-md transition-transform hover:scale-[1.02] active:scale-95"
        >
          Back to sign in
        </Link>
      </div>
    </div>
  )
}
