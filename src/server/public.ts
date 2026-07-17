import { createServerFn } from '@tanstack/react-start'
import { and, asc, desc, eq, like, sql } from 'drizzle-orm'
import { z } from 'zod'

import { db } from '#/db/index.ts'
import { awardedBadges, memories, user, TRACKS } from '#/db/schema.ts'

const directoryInput = z.object({
  track: z.enum(TRACKS).optional(),
  search: z.string().trim().max(80).optional(),
})

export const getGraduatesDirectory = createServerFn()
  .validator(directoryInput)
  .handler(async ({ data }) => {
    const rows = await db
      .select({
        name: user.name,
        slug: user.slug,
        photoUrl: user.photoUrl,
        track: user.track,
        bio: user.bio,
        badgeCount: sql<number>`count(${awardedBadges.id})`,
      })
      .from(user)
      .leftJoin(awardedBadges, eq(awardedBadges.studentId, user.id))
      .where(
        and(
          eq(user.role, 'student'),
          eq(user.isActive, true),
          data.track ? eq(user.track, data.track) : undefined,
          data.search ? like(user.name, `%${data.search}%`) : undefined,
        ),
      )
      .groupBy(user.id)
      .orderBy(asc(user.name))
    return rows
  })

/**
 * Absolute site origin for building canonical / OG-image URLs in route `head()`.
 * SITE_URL wins (set it in production behind a proxy/CDN); otherwise derive from
 * the incoming request's forwarded host + protocol. Runs on SSR and on client
 * navigations (as an RPC), so `head()` always gets an absolute URL.
 */
export const getSiteOrigin = createServerFn().handler(async (): Promise<string> => {
  const envUrl = process.env.SITE_URL?.trim()
  if (envUrl) return envUrl.replace(/\/+$/, '')
  try {
    const { getRequestHost, getRequestProtocol } = await import('@tanstack/react-start/server')
    const host = getRequestHost()
    if (host) return `${getRequestProtocol() ?? 'https'}://${host}`
  } catch {
    // no request context (e.g. build-time) — fall through to localhost default
  }
  return 'http://localhost:3000'
})

export const getGraduateBySlug = createServerFn()
  .validator(z.object({ slug: z.string().min(1).max(120) }))
  .handler(async ({ data }) => {
    const graduate = await db.query.user.findFirst({
      where: and(eq(user.slug, data.slug), eq(user.role, 'student'), eq(user.isActive, true)),
      columns: {
        id: true,
        name: true,
        slug: true,
        track: true,
        bio: true,
        photoUrl: true,
      },
      with: {
        project: true,
        badges: {
          with: { badgeType: true },
          orderBy: (badges, { desc: d }) => [d(badges.awardedAt)],
        },
        feedbackReceived: {
          with: { instructor: { columns: { name: true, photoUrl: true, track: true } } },
        },
        messagesReceived: {
          where: (messages, { eq: e }) => e(messages.isPublic, true),
          orderBy: (messages, { desc: d }) => [d(messages.createdAt)],
          with: { author: { columns: { name: true, slug: true, photoUrl: true } } },
        },
      },
    })

    // Surface the student's own track-instructor testimonial first; otherwise
    // newest wins. (Multiple instructors may have written feedback.)
    if (graduate?.feedbackReceived.length) {
      graduate.feedbackReceived.sort((a, b) => {
        const aOwn = a.instructor.track === graduate.track ? 0 : 1
        const bOwn = b.instructor.track === graduate.track ? 0 : 1
        if (aOwn !== bOwn) return aOwn - bOwn
        return b.createdAt.getTime() - a.createdAt.getTime()
      })
    }

    return graduate ?? null
  })

export const getMemories = createServerFn()
  .validator(z.object({ limit: z.number().int().min(1).max(100).default(60) }))
  .handler(async ({ data }) => {
    return db.query.memories.findMany({
      orderBy: [desc(memories.createdAt)],
      limit: data.limit,
      with: { uploader: { columns: { name: true } } },
    })
  })

export const getLandingStats = createServerFn().handler(async () => {
  const counts = await db
    .select({ track: user.track, count: sql<number>`count(*)` })
    .from(user)
    .where(and(eq(user.role, 'student'), eq(user.isActive, true)))
    .groupBy(user.track)

  const marquee = await db
    .select({ name: user.name, slug: user.slug, photoUrl: user.photoUrl })
    .from(user)
    .where(and(eq(user.role, 'student'), eq(user.isActive, true)))
    .orderBy(sql`random()`)
    .limit(18)

  const [{ memoriesCount }] = await db
    .select({ memoriesCount: sql<number>`count(*)` })
    .from(memories)

  return {
    trackCounts: Object.fromEntries(counts.map((c) => [c.track ?? 'unknown', c.count])) as Record<
      string,
      number
    >,
    totalStudents: counts.reduce((sum, c) => sum + c.count, 0),
    memoriesCount,
    marquee,
  }
})
