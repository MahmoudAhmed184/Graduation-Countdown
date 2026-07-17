import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/graduate/$slug')({ component: GraduateCardPage })

function GraduateCardPage() {
  const { slug } = Route.useParams()
  return (
    <div className="px-8 pt-32 pb-8">
      <h1 className="font-display text-4xl">Graduation card</h1>
      <p className="mt-4 text-ink-muted">Card for “{slug}” coming soon.</p>
    </div>
  )
}
