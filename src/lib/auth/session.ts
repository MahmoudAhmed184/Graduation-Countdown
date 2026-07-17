import { createServerFn } from '@tanstack/react-start'

import type { Role, Track } from '#/db/schema.ts'

export interface SessionUser {
  id: string
  name: string
  email: string
  role: Role
  track: Track | null
  slug: string | null
  photoUrl: string | null
  isActive: boolean
}

/**
 * Router-context session loader. Called from the root route's beforeLoad so
 * every route (and the header) can read the current user. Runs on SSR and on
 * client navigations (cookies ride along the RPC request). The actual session
 * resolution lives in the server-only `session.server.ts`.
 */
export const getSessionFn = createServerFn().handler(
  async (): Promise<{ user: SessionUser } | null> => {
    const { resolveSessionUser } = await import('#/lib/auth/session.server.ts')
    const user = await resolveSessionUser()
    return user ? { user } : null
  },
)
