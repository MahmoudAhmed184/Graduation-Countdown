import { Link, useRouter } from '@tanstack/react-router'
import { LayoutDashboard, LogIn, LogOut, Shield, Users } from 'lucide-react'

import { Avatar, AvatarFallback, AvatarImage } from '#/components/ui/avatar.tsx'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '#/components/ui/dropdown-menu.tsx'
import { authClient } from '#/lib/auth/client.ts'
import type { SessionUser } from '#/lib/auth/session.ts'

import { SoundToggle } from './SoundToggle.tsx'
import { ThemeToggle } from './ThemeToggle.tsx'

const navLinks = [
  { to: '/', label: 'Countdown', exact: true },
  { to: '/graduates', label: 'Graduates' },
  { to: '/memories', label: 'Memories' },
] as const

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')
}

export function SiteHeader({ session }: { session: { user: SessionUser } | null }) {
  return (
    <header className="fixed inset-x-0 top-4 z-40 px-3 sm:px-4">
      <div className="glass mx-auto flex h-14 max-w-5xl items-center justify-between gap-2 rounded-2xl pr-2.5 pl-3.5 sm:pr-3 sm:pl-4">
        <Link to="/" aria-label="ITI Class of 2026 home" className="flex shrink-0 items-center gap-2.5">
          <img src="/logo.png" alt="ITI logo" className="h-8 w-auto" />
          <span className="hidden font-display text-lg leading-none font-semibold tracking-tight whitespace-nowrap sm:block">
            Class of <span className="text-crimson">2026</span>
          </span>
        </Link>

        <nav className="flex items-center gap-0.5 sm:gap-2">
          {navLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              activeOptions={{ exact: 'exact' in link && link.exact }}
              className={
                link.to === '/'
                  ? 'hidden rounded-full px-2.5 py-1.5 text-sm font-medium whitespace-nowrap text-ink-muted transition-colors hover:bg-surface-sunken hover:text-ink min-[460px]:inline-block sm:px-3'
                  : 'rounded-full px-2 py-1.5 text-[13px] font-medium whitespace-nowrap text-ink-muted transition-colors hover:bg-surface-sunken hover:text-ink sm:px-3 sm:text-sm'
              }
              activeProps={{ className: 'text-crimson hover:text-crimson' }}
            >
              {link.label}
            </Link>
          ))}
          <span className="mx-1 hidden h-5 w-px bg-border sm:block" aria-hidden />
          <SoundToggle />
          <ThemeToggle />
          {session ? (
            <AccountMenu user={session.user} />
          ) : (
            <>
              <Link
                to="/login"
                aria-label="Sign in"
                className="facet-crimson ml-0.5 grid size-8 shrink-0 place-items-center rounded-full shadow-md transition-transform hover:scale-[1.04] active:scale-95 sm:hidden"
              >
                <LogIn className="size-4" aria-hidden />
              </Link>
              <Link
                to="/login"
                className="facet-crimson ml-1 hidden rounded-full px-4 py-1.5 text-sm font-semibold shadow-md transition-transform hover:scale-[1.04] active:scale-95 sm:block"
              >
                Sign in
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  )
}

function AccountMenu({ user }: { user: SessionUser }) {
  const router = useRouter()
  const canInstruct = user.role === 'instructor' || user.role === 'admin'
  const isAdmin = user.role === 'admin'

  async function signOut() {
    await authClient.signOut()
    await router.invalidate()
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="ml-1 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-crimson/60"
        aria-label="Account menu"
      >
        <Avatar className="size-9 border border-border">
          {user.photoUrl ? <AvatarImage src={user.photoUrl} alt={user.name} /> : null}
          <AvatarFallback className="facet-crimson text-xs font-semibold">
            {initials(user.name)}
          </AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="glass w-56 border-border text-ink"
        sideOffset={10}
      >
        <DropdownMenuLabel className="flex flex-col gap-0.5">
          <span className="font-display text-sm font-semibold">{user.name}</span>
          <span className="text-xs font-normal text-ink-muted">{user.email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link to="/dashboard" className="cursor-pointer">
            <LayoutDashboard />
            Dashboard
          </Link>
        </DropdownMenuItem>
        {canInstruct ? (
          <DropdownMenuItem asChild>
            <Link to="/instructor" className="cursor-pointer">
              <Users />
              Instructor
            </Link>
          </DropdownMenuItem>
        ) : null}
        {isAdmin ? (
          <DropdownMenuItem asChild>
            <Link to="/admin" className="cursor-pointer">
              <Shield />
              Admin
            </Link>
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          className="cursor-pointer"
          onSelect={() => void signOut()}
        >
          <LogOut />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
