import { createAuthClient } from 'better-auth/react'

/**
 * Browser auth client. baseURL defaults to the current origin, so the
 * `/api/auth/*` route serves it.
 */
export const authClient = createAuthClient()
