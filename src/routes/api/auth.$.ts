import { createFileRoute } from '@tanstack/react-router'

/**
 * Better Auth catch-all. Serves every `/api/auth/*` endpoint (Google OAuth
 * sign-in & callback, get-session, sign-out, …) over GET and POST. The auth
 * instance is imported dynamically so it never enters the client bundle.
 */
export const Route = createFileRoute('/api/auth/$')({
  server: {
    handlers: {
      GET: async ({ request }) => (await import('#/lib/auth/auth.server.ts')).auth.handler(request),
      POST: async ({ request }) =>
        (await import('#/lib/auth/auth.server.ts')).auth.handler(request),
    },
  },
})
