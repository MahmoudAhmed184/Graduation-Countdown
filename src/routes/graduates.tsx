import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/graduates')({ component: GraduatesPage })

function GraduatesPage() {
  return (
    <div className="px-8 pt-32 pb-8">
      <h1 className="font-display text-4xl">Graduates</h1>
      <p className="mt-4 text-ink-muted">Directory coming soon.</p>
    </div>
  )
}
