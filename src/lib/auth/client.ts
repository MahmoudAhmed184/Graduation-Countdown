import { magicLinkClient } from 'better-auth/client/plugins'
import { createAuthClient } from 'better-auth/react'

/**
 * Browser auth client. baseURL defaults to the current origin, so the
 * `/api/auth/*` route serves it. Magic-link plugin exposes
 * `authClient.signIn.magicLink(...)`.
 */
export const authClient = createAuthClient({
  plugins: [magicLinkClient()],
})
