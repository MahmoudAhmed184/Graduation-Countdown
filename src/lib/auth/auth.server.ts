import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { magicLink } from 'better-auth/plugins/magic-link'
import { tanstackStartCookies } from 'better-auth/tanstack-start'

import { db } from '#/db/index.ts'
import * as schema from '#/db/schema.ts'
import { sendEmail } from '#/lib/email/index.ts'

const baseURL = process.env.BETTER_AUTH_URL ?? 'http://localhost:3000'
const trustedOrigins = [
  'http://localhost:3000',
  'http://localhost:3001',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:3001',
  process.env.BETTER_AUTH_URL,
  process.env.SITE_URL,
  process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : undefined,
  process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined,
]
  .filter((origin): origin is string => Boolean(origin))
  .map((origin) => origin.replace(/\/+$/, ''))

/**
 * Server-only Better Auth instance. MUST only be imported from server-only
 * positions — dynamically inside createServerFn / middleware handlers, or the
 * `/api/auth/$` server route. The `.server.ts` suffix enlists TanStack Start's
 * import protection so a stray client import fails the build.
 */
export const auth = betterAuth({
  baseURL,
  secret: process.env.BETTER_AUTH_SECRET,
  trustedOrigins: [...new Set(trustedOrigins)],
  database: drizzleAdapter(db, { provider: 'sqlite', schema }),
  // Passwords are never used — magic link only. No email/password provider.
  user: {
    // Extra columns live on our `user` table. `input: false` stops clients from
    // ever setting them through auth endpoints.
    additionalFields: {
      role: { type: 'string', input: false, required: false },
      track: { type: 'string', input: false, required: false },
      slug: { type: 'string', input: false, required: false },
      bio: { type: 'string', input: false, required: false },
      photoUrl: { type: 'string', input: false, required: false },
      isActive: { type: 'boolean', input: false, required: false },
    },
  },
  plugins: [
    magicLink({
      // Accounts are created by the admin — never self-signup.
      disableSignUp: true,
      // 15 minutes, single-use (token consumed atomically on first verify).
      expiresIn: 900,
      sendMagicLink: async ({ email, url }) => {
        await sendEmail({
          to: email,
          subject: 'Your ITI Graduation sign-in link',
          text: [
            'Welcome back to the ITI Graduation platform.',
            '',
            'Click the link below to sign in — it expires in 15 minutes and can be used once:',
            '',
            url,
            '',
            "If you didn't request this, you can safely ignore this email.",
          ].join('\n'),
        })
      },
    }),
    // MUST be last: bridges Better Auth's Set-Cookie into TanStack Start.
    tanstackStartCookies(),
  ],
})
