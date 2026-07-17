import { createMiddleware } from '@tanstack/react-start'

import type { Role } from '#/db/schema.ts'

/**
 * Real server-side enforcement for server functions (route guards are UX only).
 * Rejects unauthenticated calls and injects a typed `{ user }` into context.
 *
 * Usage: `createServerFn().middleware([authMiddleware]).handler(({ context }) => context.user)`
 */
export const authMiddleware = createMiddleware({ type: 'function' }).server(async ({ next }) => {
  const { resolveSessionUser } = await import('#/lib/auth/session.server.ts')
  const user = await resolveSessionUser()
  if (!user) throw new Error('UNAUTHORIZED: sign in required')
  return next({ context: { user } })
})

/**
 * Role-gated variant. Rejects unauthenticated calls and calls from users whose
 * role is not in `roles`.
 *
 * Usage: `createServerFn().middleware([requireRole('admin')]).handler(...)`
 */
export function requireRole(...roles: Role[]) {
  return createMiddleware({ type: 'function' }).server(async ({ next }) => {
    const { resolveSessionUser } = await import('#/lib/auth/session.server.ts')
    const user = await resolveSessionUser()
    if (!user) throw new Error('UNAUTHORIZED: sign in required')
    if (!roles.includes(user.role)) throw new Error('FORBIDDEN: insufficient role')
    return next({ context: { user } })
  })
}
