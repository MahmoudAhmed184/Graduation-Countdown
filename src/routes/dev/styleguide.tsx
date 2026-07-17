import { createFileRoute, notFound } from '@tanstack/react-router'

import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '#/components/ui/card'
import { Input } from '#/components/ui/input'

export const Route = createFileRoute('/dev/styleguide')({
  beforeLoad: () => {
    if (!import.meta.env.DEV) throw notFound()
  },
  component: StyleguidePage,
})

const tokenSwatches = [
  'bg-surface',
  'bg-surface-raised',
  'bg-surface-sunken',
  'bg-ink',
  'bg-ink-muted',
  'bg-crimson',
  'bg-crimson-soft',
  'bg-gold',
  'bg-gold-soft',
  'bg-gold-strong',
  'bg-track-os',
  'bg-track-pdbi',
  'bg-track-uiux',
]

function toggleDark() {
  document.documentElement.classList.toggle('dark')
}

function StyleguidePage() {
  return (
    <div className="min-h-screen bg-surface p-10 text-ink">
      <div className="mx-auto max-w-5xl space-y-12">
        <header className="flex items-center justify-between">
          <div>
            <p className="text-sm tracking-[0.2em] text-ink-muted uppercase">Dev only</p>
            <h1 className="font-display text-5xl font-semibold">Styleguide</h1>
          </div>
          <Button onClick={toggleDark} variant="outline">
            Toggle theme
          </Button>
        </header>

        <section>
          <h2 className="mb-4 font-display text-2xl">Color tokens</h2>
          <div className="grid grid-cols-3 gap-4 sm:grid-cols-5">
            {tokenSwatches.map((cls) => (
              <div key={cls} className="space-y-1">
                <div className={`h-16 rounded-lg border border-border ${cls}`} />
                <p className="font-numeric text-xs text-ink-muted">{cls.slice(3)}</p>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2 className="mb-4 font-display text-2xl">Typography</h2>
          <div className="space-y-3">
            <p className="font-display text-6xl font-semibold">The night before the ceremony</p>
            <p className="font-display text-foil text-6xl font-semibold">
              Gold foil headline
            </p>
            <p className="font-sans text-lg text-ink-muted">
              Body text in Outfit — a full-stack celebration platform for the ITI intake.
            </p>
            <p className="font-numeric text-7xl font-medium tabular-nums">04 : 18 : 36 : 59</p>
          </div>
        </section>

        <section>
          <h2 className="mb-4 font-display text-2xl">Surfaces</h2>
          <div className="diamond-band rounded-2xl bg-surface-sunken p-10">
            <div className="grid gap-6 sm:grid-cols-2">
              <div className="glass rounded-2xl p-6">
                <p className="font-display text-xl">Glass card</p>
                <p className="mt-2 text-sm text-ink-muted">
                  Frosted white in the morning, smoky navy at night — with a glow bleed.
                </p>
              </div>
              <Card>
                <CardHeader>
                  <CardTitle>shadcn Card</CardTitle>
                  <CardDescription>Inherits the semantic slots.</CardDescription>
                </CardHeader>
                <CardContent>
                  <Input placeholder="Search graduates…" />
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        <section>
          <h2 className="mb-4 font-display text-2xl">Buttons & chips</h2>
          <div className="flex flex-wrap items-center gap-4">
            <Button>Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="outline">Outline</Button>
            <button className="facet-gold rounded-xl px-6 py-2.5 font-semibold shadow-lg transition-transform hover:scale-[1.03] active:scale-95">
              Meet the Graduates
            </button>
            <button className="facet-crimson rounded-xl px-6 py-2.5 font-semibold shadow-lg transition-transform hover:scale-[1.03] active:scale-95">
              Celebrate
            </button>
            <Badge>Badge</Badge>
            <span className="rounded-full bg-track-os/15 px-3 py-1 text-sm font-medium text-track-os">
              Open Source
            </span>
            <span className="rounded-full bg-track-pdbi/15 px-3 py-1 text-sm font-medium text-track-pdbi">
              PD &amp; BI
            </span>
            <span className="rounded-full bg-track-uiux/15 px-3 py-1 text-sm font-medium text-track-uiux">
              UI/UX
            </span>
          </div>
        </section>

        <section>
          <h2 className="mb-4 font-display text-2xl">Motion primitives (CSS)</h2>
          <div className="flex gap-8">
            <div className="animate-float glass grid size-24 place-items-center rounded-2xl">
              float
            </div>
            <div className="animate-pulse-glow grid size-24 place-items-center rounded-2xl bg-surface-raised">
              glow
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
