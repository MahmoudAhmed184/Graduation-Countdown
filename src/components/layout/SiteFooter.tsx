import { Link } from '@tanstack/react-router'

export function SiteFooter() {
  return (
    <footer className="diamond-band mt-24 border-t border-border bg-surface-sunken">
      <div className="mx-auto flex max-w-5xl flex-col items-center gap-6 px-6 py-14 text-center">
        <img src="/logo.png" alt="ITI logo" className="h-12 w-auto" />
        <p className="font-display text-2xl font-semibold">
          One journey. Three tracks. <span className="text-foil">One unforgettable night.</span>
        </p>
        <nav className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-ink-muted">
          <Link to="/" className="transition-colors hover:text-ink">
            Countdown
          </Link>
          <Link to="/graduates" className="transition-colors hover:text-ink">
            Graduates
          </Link>
          <Link to="/memories" className="transition-colors hover:text-ink">
            Memories
          </Link>
          <Link to="/login" className="transition-colors hover:text-ink">
            Sign in
          </Link>
        </nav>
        <p className="text-xs text-ink-muted">
          A celebration built with ❤️ by the graduates — not an official ITI product.
        </p>
      </div>
    </footer>
  )
}
