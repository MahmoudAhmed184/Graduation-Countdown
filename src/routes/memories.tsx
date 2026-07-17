import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/memories')({ component: MemoriesPage })

function MemoriesPage() {
  return (
    <div className="px-8 pt-32 pb-8">
      <h1 className="font-display text-4xl">Memory gallery</h1>
      <p className="mt-4 text-ink-muted">Shared memories coming soon.</p>
    </div>
  )
}
