import { createServerFn } from '@tanstack/react-start'
import { and, asc, eq, sql } from 'drizzle-orm'
import { z } from 'zod'

import { db } from '#/db/index.ts'
import { awardedBadges, badgeTypes, instructorFeedback, user } from '#/db/schema.ts'
import { requireRole } from '#/lib/auth/middleware.ts'
import type { SessionUser } from '#/lib/auth/session.ts'

const instructorOnly = requireRole('instructor', 'admin')

/**
 * Resolve the target of a feedback/badge action by slug and enforce the
 * track rule: instructors may only act on ACTIVE students in their OWN track;
 * admins (track === null) may act on any track. Returns the student id/track.
 */
async function resolveTargetStudent(slug: string, me: SessionUser) {
  const student = await db.query.user.findFirst({
    where: and(eq(user.slug, slug), eq(user.role, 'student'), eq(user.isActive, true)),
    columns: { id: true, track: true },
  })
  if (!student) throw new Error('VALIDATION: target is not an active student')
  if (me.track && student.track !== me.track) {
    throw new Error('FORBIDDEN: you can only manage students in your own track')
  }
  return student
}

/* ------------------------------------------------------------------ *
 * Read: students I'm responsible for, with badges + my feedback.
 * ------------------------------------------------------------------ */

export const getMyTrackStudents = createServerFn()
  .middleware([instructorOnly])
  .handler(async ({ context }) => {
    const me = context.user

    const rows = await db.query.user.findMany({
      // Instructors are scoped to their track; admins (track null) see everyone.
      where: and(
        eq(user.role, 'student'),
        eq(user.isActive, true),
        me.track ? eq(user.track, me.track) : undefined,
      ),
      columns: {
        id: true,
        name: true,
        slug: true,
        photoUrl: true,
        bio: true,
        track: true,
      },
      with: {
        project: { columns: { title: true } },
        badges: {
          columns: { id: true, badgeTypeId: true },
          with: { badgeType: { columns: { name: true, icon: true } } },
          orderBy: (b, { desc: d }) => [d(b.awardedAt)],
        },
        // Only MY feedback row (unique per instructor+student).
        feedbackReceived: {
          where: (f, { eq: e }) => e(f.instructorId, me.id),
          columns: { id: true, message: true },
        },
      },
      orderBy: [asc(user.name)],
    })

    return rows.map((s) => ({
      id: s.id,
      name: s.name,
      slug: s.slug,
      photoUrl: s.photoUrl,
      bio: s.bio,
      track: s.track,
      projectTitle: s.project?.title ?? null,
      badges: s.badges.map((b) => ({
        id: b.id,
        badgeTypeId: b.badgeTypeId,
        name: b.badgeType.name,
        icon: b.badgeType.icon,
      })),
      myFeedback: s.feedbackReceived[0]?.message ?? null,
    }))
  })

/* ------------------------------------------------------------------ *
 * Read: all badge types with a total award count.
 * ------------------------------------------------------------------ */

export const getBadgeTypes = createServerFn()
  .middleware([instructorOnly])
  .handler(async () => {
    return db
      .select({
        id: badgeTypes.id,
        name: badgeTypes.name,
        icon: badgeTypes.icon,
        description: badgeTypes.description,
        awardCount: sql<number>`count(${awardedBadges.id})`,
      })
      .from(badgeTypes)
      .leftJoin(awardedBadges, eq(awardedBadges.badgeTypeId, badgeTypes.id))
      .groupBy(badgeTypes.id)
      .orderBy(asc(badgeTypes.name))
  })

/* ------------------------------------------------------------------ *
 * Feedback (upsert on unique instructor+student → the card testimonial).
 * ------------------------------------------------------------------ */

export const upsertFeedback = createServerFn({ method: 'POST' })
  .middleware([instructorOnly])
  .validator(
    z.object({
      studentSlug: z.string().trim().min(1),
      message: z
        .string()
        .trim()
        .min(10, 'Feedback must be at least 10 characters')
        .max(1000, 'Feedback must be 1000 characters or fewer'),
    }),
  )
  .handler(async ({ data, context }) => {
    const student = await resolveTargetStudent(data.studentSlug, context.user)
    await db
      .insert(instructorFeedback)
      .values({
        instructorId: context.user.id,
        studentId: student.id,
        message: data.message,
      })
      .onConflictDoUpdate({
        target: [instructorFeedback.instructorId, instructorFeedback.studentId],
        set: { message: data.message },
      })
    return { ok: true }
  })

export const deleteMyFeedback = createServerFn({ method: 'POST' })
  .middleware([instructorOnly])
  .validator(z.object({ studentSlug: z.string().trim().min(1) }))
  .handler(async ({ data, context }) => {
    const target = await db.query.user.findFirst({
      where: eq(user.slug, data.studentSlug),
      columns: { id: true },
    })
    if (!target) throw new Error('VALIDATION: student not found')
    await db
      .delete(instructorFeedback)
      .where(
        and(
          eq(instructorFeedback.instructorId, context.user.id),
          eq(instructorFeedback.studentId, target.id),
        ),
      )
    return { ok: true }
  })

/* ------------------------------------------------------------------ *
 * Badges (award / revoke — cohort-managed, in-track).
 * ------------------------------------------------------------------ */

export const awardBadge = createServerFn({ method: 'POST' })
  .middleware([instructorOnly])
  .validator(z.object({ studentSlug: z.string().trim().min(1), badgeTypeId: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    const student = await resolveTargetStudent(data.studentSlug, context.user)

    const badge = await db.query.badgeTypes.findFirst({
      where: eq(badgeTypes.id, data.badgeTypeId),
      columns: { id: true },
    })
    if (!badge) throw new Error('VALIDATION: unknown badge type')

    const existing = await db.query.awardedBadges.findFirst({
      where: and(
        eq(awardedBadges.badgeTypeId, data.badgeTypeId),
        eq(awardedBadges.studentId, student.id),
      ),
      columns: { id: true },
    })
    if (existing) throw new Error('VALIDATION: already has this badge')

    await db.insert(awardedBadges).values({
      badgeTypeId: data.badgeTypeId,
      studentId: student.id,
      awardedBy: context.user.id,
    })
    return { ok: true }
  })

export const revokeBadge = createServerFn({ method: 'POST' })
  .middleware([instructorOnly])
  .validator(z.object({ studentSlug: z.string().trim().min(1), badgeTypeId: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    const student = await resolveTargetStudent(data.studentSlug, context.user)
    await db
      .delete(awardedBadges)
      .where(
        and(
          eq(awardedBadges.badgeTypeId, data.badgeTypeId),
          eq(awardedBadges.studentId, student.id),
        ),
      )
    return { ok: true }
  })
