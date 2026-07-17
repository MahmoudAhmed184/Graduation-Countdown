import { createFileRoute } from '@tanstack/react-router'

/**
 * Dynamic Open Graph card endpoint: GET /api/og/:slug -> 1200×630 PNG.
 *
 * Social scrapers must never see a broken image, so every failure path still
 * returns a valid card with HTTP 200 (or, as a last resort, a 302 to the static
 * logo). The renderer and DB are imported dynamically to keep satori/resvg and
 * their native bindings out of the client bundle.
 *
 * The literal slug `_site` renders the brand-only generic card (used by the root
 * route's default og:image).
 */

const CACHE_CONTROL = 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800'

function pngResponse(buffer: Buffer): Response {
  return new Response(new Uint8Array(buffer), {
    status: 200,
    headers: {
      'content-type': 'image/png',
      'cache-control': CACHE_CONTROL,
    },
  })
}

async function loadIntakeName(): Promise<string> {
  try {
    const { db } = await import('#/db/index.ts')
    const settings = await db.query.siteSettings.findFirst()
    return settings?.intakeName ?? 'ITI · Class of 2026'
  } catch {
    return 'ITI · Class of 2026'
  }
}

export const Route = createFileRoute('/api/og/$slug')({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const slug = params.slug.replace(/\.png$/i, '')
        const { renderGraduateCard } = await import('#/lib/og/render-card.server.ts')

        // Render the generic brand card — shared by the `_site` slug and by all
        // not-found / error fallbacks so previews never break.
        const renderGeneric = async () => {
          const intakeName = await loadIntakeName()
          return pngResponse(
            await renderGraduateCard({
              name: 'ITI Class of 2026',
              intakeName,
              generic: true,
            }),
          )
        }

        try {
          if (slug === '_site') return await renderGeneric()

          const { db } = await import('#/db/index.ts')
          const { and, eq, sql } = await import('drizzle-orm')
          const { awardedBadges, siteSettings, user } = await import('#/db/schema.ts')

          const [row] = await db
            .select({
              name: user.name,
              track: user.track,
              photoUrl: user.photoUrl,
              badgeCount: sql<number>`count(${awardedBadges.id})`,
              intakeName: sql<string | null>`(select ${siteSettings.intakeName} from ${siteSettings} limit 1)`,
            })
            .from(user)
            .leftJoin(awardedBadges, eq(awardedBadges.studentId, user.id))
            .where(and(eq(user.slug, slug), eq(user.role, 'student'), eq(user.isActive, true)))
            .groupBy(user.id)
            .limit(1)

          // Unknown / inactive slug -> generic card, still HTTP 200.
          if (!row) return await renderGeneric()

          return pngResponse(
            await renderGraduateCard({
              name: row.name,
              track: row.track,
              photoUrl: row.photoUrl,
              badgeCount: Number(row.badgeCount ?? 0),
              intakeName: row.intakeName ?? 'ITI · Class of 2026',
            }),
          )
        } catch {
          // Renderer / DB failure: try the generic card; if even that fails,
          // fall back to the static logo rather than a 500 with no body.
          try {
            return await renderGeneric()
          } catch {
            return new Response(null, {
              status: 302,
              headers: { location: '/logo.png', 'cache-control': 'public, max-age=60' },
            })
          }
        }
      },
    },
  },
})
