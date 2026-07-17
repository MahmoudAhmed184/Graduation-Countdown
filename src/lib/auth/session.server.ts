import { getRequest } from '@tanstack/react-start/server'

import type { Role, Track } from '#/db/schema.ts'
import { auth } from '#/lib/auth/auth.server.ts'
import type { SessionUser } from '#/lib/auth/session.ts'

/**
 * Resolves the current user from the request cookies. Server-only (`.server.ts`
 * import protection) — imported dynamically from createServerFn / middleware
 * handlers so nothing here reaches the client bundle. Returns null when signed
 * out OR when the account is deactivated.
 */
export async function resolveSessionUser(): Promise<SessionUser | null> {
  const request = getRequest()
  const session = await auth.api.getSession({ headers: request.headers })
  if (!session?.user) return null

  const u = session.user as {
    id: string
    name: string
    email: string
    role?: Role
    track?: Track | null
    slug?: string | null
    photoUrl?: string | null
    isActive?: boolean
  }

  // Deactivated accounts are treated as signed out everywhere.
  if (u.isActive === false) return null

  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role ?? 'student',
    track: u.track ?? null,
    slug: u.slug ?? null,
    photoUrl: u.photoUrl ?? null,
    isActive: u.isActive ?? true,
  }
}
