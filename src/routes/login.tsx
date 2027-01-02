import { useState } from 'react'
import { createFileRoute, redirect } from '@tanstack/react-router'
import { Loader2, Mail } from 'lucide-react'

import { Input } from '#/components/ui/input.tsx'
import { Label } from '#/components/ui/label.tsx'
import { authClient } from '#/lib/auth/client.ts'

export const Route = createFileRoute('/login')({
  beforeLoad: ({ context }) => {
    if (context.session) throw redirect({ to: '/dashboard' })
  },
  component: LoginPage,
})

type Status = 'idle' | 'sending' | 'sent' | 'error'

function LoginPage() {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<Status>('idle')
  const [error, setError] = useState<string | null>(null)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = email.trim()
    if (!trimmed) return
    setStatus('sending')
    setError(null)

    const { error: signInError } = await authClient.signIn.magicLink({
      email: trimmed,
      callbackURL: '/dashboard',
      errorCallbackURL: '/auth/error',
    })

    if (signInError) {
      setStatus('error')
      // disableSignUp rejects unknown emails; keep the copy friendly + non-enumerating.
      setError(
        "We couldn't send a link to that address. Make sure you're using the email your account was created with.",
      )
      return
    }
    setStatus('sent')
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-32">
      <div className="glass rounded-3xl p-8 sm:p-10">
        {status === 'sent' ? (
          <div className="text-center">
            <div className="mx-auto mb-6 flex size-14 items-center justify-center rounded-2xl facet-crimson">
              <Mail className="size-6" />
            </div>
            <h1 className="font-display text-3xl font-semibold">Check your inbox</h1>
            <p className="mt-3 text-ink-muted">
              We sent a magic sign-in link to <span className="text-ink">{email.trim()}</span>. It
              expires in 15 minutes and works once.
            </p>
            {import.meta.env.DEV ? (
              <p className="mt-4 rounded-xl border border-border bg-surface-sunken px-4 py-3 text-sm text-ink-muted">
                In development, the link is printed to the dev-server terminal instead of being
                emailed.
              </p>
            ) : null}
            <button
              type="button"
              onClick={() => {
                setStatus('idle')
                setError(null)
              }}
              className="mt-6 text-sm font-medium text-crimson hover:underline"
            >
              Use a different email
            </button>
          </div>
        ) : (
          <>
            <p className="mb-3 text-sm font-semibold tracking-[0.22em] text-crimson uppercase">
              Welcome back
            </p>
            <h1 className="font-display text-4xl font-semibold">Sign in</h1>
            <p className="mt-3 text-ink-muted">
              Enter your email and we'll send you a one-tap magic link — no password required.
            </p>

            <form onSubmit={onSubmit} className="mt-8 space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email address</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  placeholder="you@iti.test"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={status === 'sending'}
                  aria-invalid={status === 'error'}
                />
              </div>

              {status === 'error' && error ? (
                <p className="text-sm text-destructive" role="alert">
                  {error}
                </p>
              ) : null}

              <button
                type="submit"
                disabled={status === 'sending'}
                className="facet-crimson flex w-full items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold shadow-md transition-transform hover:scale-[1.02] active:scale-95 disabled:pointer-events-none disabled:opacity-60"
              >
                {status === 'sending' ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Sending link…
                  </>
                ) : (
                  'Send magic link'
                )}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  )
}
