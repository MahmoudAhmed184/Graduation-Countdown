import { config } from 'dotenv'

/**
 * Bootstrap (or promote) the first admin user against WHATEVER DATABASE_URL
 * points at — including a production Turso database. This is how the very first
 * admin gets in: sign-up is disabled, so the admin row must exist before anyone
 * can request a magic link.
 *
 * Unlike scripts/seed.ts, this makes NO assumption about the database being a
 * local file. It is idempotent: run it repeatedly and you always end up with
 * exactly one row for ADMIN_EMAIL, role='admin', isActive=true, verified.
 *
 * Usage:
 *   ADMIN_EMAIL=you@iti.gov.eg ADMIN_NAME="Site Admin" pnpm bootstrap:admin
 *   pnpm bootstrap:admin you@iti.gov.eg "Site Admin"     # (email, name) as argv
 */

config({ path: ['.env.local', '.env'] })

const email = (process.argv[2] ?? process.env.ADMIN_EMAIL ?? '').trim().toLowerCase()
const name = (process.argv[3] ?? process.env.ADMIN_NAME ?? 'Site Admin').trim()

if (!email || !email.includes('@')) {
  console.error(
    'Missing admin email. Provide ADMIN_EMAIL env var or pass it as the first argument:\n' +
      '  ADMIN_EMAIL=you@example.com ADMIN_NAME="Site Admin" pnpm bootstrap:admin',
  )
  process.exit(1)
}

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL is not set. Set it (Turso libsql://… or file:…) and retry.')
  process.exit(1)
}

const { db } = await import('../src/db/index.ts')
const { user } = await import('../src/db/schema.ts')
const { eq } = await import('drizzle-orm')

const existing = await db.select({ id: user.id }).from(user).where(eq(user.email, email)).limit(1)

if (existing.length > 0) {
  await db
    .update(user)
    .set({ role: 'admin', name, isActive: true, emailVerified: true, updatedAt: new Date() })
    .where(eq(user.email, email))
  console.log(`Promoted existing user to admin: ${email}`)
} else {
  await db.insert(user).values({
    name,
    email,
    role: 'admin',
    isActive: true,
    emailVerified: true,
  })
  console.log(`Created admin user: ${email}`)
}

console.log('Done. Request a magic link for this address to sign in.')
process.exit(0)
