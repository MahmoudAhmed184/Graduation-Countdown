import { Link, createFileRoute, notFound } from '@tanstack/react-router'
import { Button } from '#/components/ui/button'
import { burstConfetti, rainConfetti, startFireworks, type FireworksShow } from '#/lib/celebration/particles.ts'
import { useTheme } from '#/lib/theme/ThemeProvider.tsx'

export const Route = createFileRoute('/dev/celebration')({
  beforeLoad: () => {
    if (!import.meta.env.DEV) throw notFound()
  },
  component: CelebrationLab,
})

let fw: Promise<FireworksShow> | null = null

function CelebrationLab() {
  const { resolved } = useTheme()

  return (
    <div className="mx-auto max-w-2xl px-8 pt-32 pb-16">
      <p className="text-sm tracking-[0.2em] text-ink-muted uppercase">Dev only</p>
      <h1 className="font-display text-4xl font-semibold">Celebration lab</h1>

      <div className="mt-8 flex flex-wrap gap-3">
        <Button onClick={() => void burstConfetti(resolved)}>Confetti burst</Button>
        <Button onClick={() => rainConfetti(resolved, 4000)} variant="secondary">
          Confetti rain (4s)
        </Button>
        <Button
          onClick={() => {
            fw = startFireworks(resolved)
            setTimeout(() => void fw?.then((i) => i.stop()), 6000)
          }}
          variant="secondary"
        >
          Fireworks (6s)
        </Button>
      </div>

      <div className="mt-10 space-y-2 text-ink-muted">
        <p>Full sequence rehearsals:</p>
        <p>
          <Link to="/" search={{ target: 'now+8s' }} className="text-crimson underline">
            /?target=now+8s
          </Link>{' '}
          — real flow, countdown hits zero in 8 seconds
        </p>
        <p>
          <Link to="/" search={{ celebrate: true }} className="text-crimson underline">
            /?celebrate=1
          </Link>{' '}
          — fire the master timeline right after load
        </p>
      </div>
    </div>
  )
}
