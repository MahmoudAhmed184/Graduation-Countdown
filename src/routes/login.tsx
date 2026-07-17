import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/login')({ component: LoginPage })

function LoginPage() {
  return (
    <div className="px-8 pt-32 pb-8">
      <h1 className="font-display text-4xl">Sign in</h1>
      <p className="mt-4 text-ink-muted">Magic-link login arrives with the auth phase.</p>
    </div>
  )
}
