import { Link } from '@tanstack/react-router'

import { SoundToggle } from './SoundToggle.tsx'
import { ThemeToggle } from './ThemeToggle.tsx'

const navLinks = [
  { to: '/', label: 'Countdown', exact: true },
  { to: '/graduates', label: 'Graduates' },
  { to: '/memories', label: 'Memories' },
] as const

export function SiteHeader() {
  return (
    <header className="fixed inset-x-0 top-4 z-40 px-4">
      <div className="glass mx-auto flex h-14 max-w-5xl items-center justify-between rounded-2xl pr-3 pl-4">
        <Link to="/" className="flex shrink-0 items-center gap-2.5">
          <img src="/logo.png" alt="ITI logo" className="h-8 w-auto" />
          <span className="hidden font-display text-lg leading-none font-semibold tracking-tight whitespace-nowrap min-[480px]:block">
            Class of <span className="text-crimson">2026</span>
          </span>
        </Link>

        <nav className="flex items-center gap-0.5 sm:gap-2">
          {navLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              activeOptions={{ exact: 'exact' in link && link.exact }}
              className="rounded-full px-2.5 py-1.5 text-sm font-medium whitespace-nowrap text-ink-muted transition-colors hover:bg-surface-sunken hover:text-ink sm:px-3"
              activeProps={{ className: 'text-crimson hover:text-crimson' }}
            >
              {link.label}
            </Link>
          ))}
          <span className="mx-1 hidden h-5 w-px bg-border sm:block" aria-hidden />
          <SoundToggle />
          <ThemeToggle />
          <Link
            to="/login"
            className="facet-crimson ml-1 hidden rounded-full px-4 py-1.5 text-sm font-semibold shadow-md transition-transform hover:scale-[1.04] active:scale-95 sm:block"
          >
            Sign in
          </Link>
        </nav>
      </div>
    </header>
  )
}
