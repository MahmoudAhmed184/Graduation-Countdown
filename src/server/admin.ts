import { createServerFn } from '@tanstack/react-start'
import { and, asc, eq, inArray, isNotNull, like, ne, or, sql } from 'drizzle-orm'
import { z } from 'zod'

import { db } from '#/db/index.ts'
import {
  awardedBadges,
  badgeTypes,
  instructorFeedback,
  memories,
  ROLES,
  session,
  siteSettings,
  TRACKS,
  user,
  wallOfLoveMessages,
} from '#/db/schema.ts'
import type { Role, Track } from '#/db/schema.ts'
import { requireRole } from '#/lib/auth/middleware.ts'
import { uniqueSlug } from '#/lib/slug.ts'

const adminOnly = requireRole('admin')

const DEFAULT_GRADUATION = new Date('2026-08-30T15:00:00.000Z')

/** All non-null slugs currently in use — passed to uniqueSlug so new students
 *  never collide. The Set is mutated by uniqueSlug across a batch. */
async function takenSlugs(): Promise<Set<string>> {
  const rows = await db
    .select({ slug: user.slug })
    .from(user)
    .where(isNotNull(user.slug))
  return new Set(rows.map((r) => r.slug).filter((s): s is string => !!s))
}

/* ------------------------------------------------------------------ *
 * Overview — settings + headline counts for the dashboard.
 * ------------------------------------------------------------------ */

export const getAdminOverview = createServerFn()
  .middleware([adminOnly])
  .handler(async () => {
    const settings = await db.query.siteSettings.findFirst()

    const roleRows = await db
      .select({ role: user.role, isActive: user.isActive, count: sql<number>`count(*)` })
      .from(user)
      .groupBy(user.role, user.isActive)

    let students = 0
    let activeStudents = 0
    let inactiveStudents = 0
    let instructors = 0
    let admins = 0
    for (const r of roleRows) {
      if (r.role === 'student') {
        students += r.count
        if (r.isActive) activeStudents += r.count
        else inactiveStudents += r.count
      } else if (r.role === 'instructor') {
        instructors += r.count
      } else if (r.role === 'admin') {
        admins += r.count
      }
    }

    const [{ badgeTypeCount }] = await db
      .select({ badgeTypeCount: sql<number>`count(*)` })
      .from(badgeTypes)
    const [{ wallCount }] = await db
      .select({ wallCount: sql<number>`count(*)` })
      .from(wallOfLoveMessages)
    const [{ memoriesCount }] = await db
      .select({ memoriesCount: sql<number>`count(*)` })
      .from(memories)

    // Distinct ACTIVE students who have received at least one instructor testimonial.
    const [{ studentsWithFeedback }] = await db
      .select({
        studentsWithFeedback: sql<number>`count(distinct ${instructorFeedback.studentId})`,
      })
      .from(instructorFeedback)
      .innerJoin(
        user,
        and(
          eq(user.id, instructorFeedback.studentId),
          eq(user.role, 'student'),
          eq(user.isActive, true),
        ),
      )

    return {
      settings: {
        graduationDate: (settings?.graduationDate ?? DEFAULT_GRADUATION).toISOString(),
        intakeName: settings?.intakeName ?? 'ITI — Class of 2026',
        welcomeMessage: settings?.welcomeMessage ?? 'The countdown to the cap toss has begun.',
      },
      counts: {
        students,
        activeStudents,
        inactiveStudents,
        instructors,
        admins,
        badgeTypeCount,
        wallCount,
        memoriesCount,
        studentsWithFeedback,
        feedbackCoverage: activeStudents > 0 ? studentsWithFeedback / activeStudents : 0,
      },
    }
  })

/* ------------------------------------------------------------------ *
 * Site settings — the singleton that drives the public countdown.
 * ------------------------------------------------------------------ */

export const updateSiteSettings = createServerFn({ method: 'POST' })
  .middleware([adminOnly])
  .validator(
    z.object({
      graduationDate: z
        .string()
        .trim()
        .refine((s) => !Number.isNaN(Date.parse(s)), 'Enter a valid date and time'),
      intakeName: z
        .string()
        .trim()
        .min(1, 'Intake name is required')
        .max(120, 'Intake name must be 120 characters or fewer'),
      welcomeMessage: z
        .string()
        .trim()
        .min(1, 'Welcome message is required')
        .max(400, 'Welcome message must be 400 characters or fewer'),
    }),
  )
  .handler(async ({ data }) => {
    const graduationDate = new Date(data.graduationDate)
    await db
      .insert(siteSettings)
      .values({
        id: 'singleton',
        graduationDate,
        intakeName: data.intakeName,
        welcomeMessage: data.welcomeMessage,
      })
      .onConflictDoUpdate({
        target: siteSettings.id,
        set: {
          graduationDate,
          intakeName: data.intakeName,
          welcomeMessage: data.welcomeMessage,
        },
      })
    return { ok: true, graduationDate: graduationDate.toISOString() }
  })

/* ------------------------------------------------------------------ *
 * Users — list / create / update / (de)activate.
 * ------------------------------------------------------------------ */

export const listUsers = createServerFn()
  .middleware([adminOnly])
  .validator(
    z
      .object({
        role: z.enum(ROLES).optional(),
        track: z.enum(TRACKS).optional(),
        q: z.string().trim().max(80).optional(),
        includeInactive: z.boolean().optional(),
      })
      .optional(),
  )
  .handler(async ({ data }) => {
    const d = data ?? {}
    const q = d.q && d.q.length > 0 ? d.q : undefined
    const rows = await db
      .select({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        track: user.track,
        slug: user.slug,
        isActive: user.isActive,
        createdAt: user.createdAt,
        badgeCount: sql<number>`count(${awardedBadges.id})`,
      })
      .from(user)
      .leftJoin(awardedBadges, eq(awardedBadges.studentId, user.id))
      .where(
        and(
          d.role ? eq(user.role, d.role) : undefined,
          d.track ? eq(user.track, d.track) : undefined,
          q ? or(like(user.name, `%${q}%`), like(user.email, `%${q}%`)) : undefined,
          d.includeInactive ? undefined : eq(user.isActive, true),
        ),
      )
      .groupBy(user.id)
      .orderBy(asc(user.role), asc(user.name))
    return rows
  })

/** Shared refinement: students & instructors need a track; admins must not. */
const userFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Name is required')
      .max(120, 'Name must be 120 characters or fewer'),
    email: z.string().trim().toLowerCase().pipe(z.email('Enter a valid email address')),
    role: z.enum(ROLES),
    track: z.enum(TRACKS).nullish(),
  })
  .superRefine((d, ctx) => {
    if (d.role === 'admin') {
      if (d.track) {
        ctx.addIssue({ code: 'custom', path: ['track'], message: 'Admins must not have a track' })
      }
    } else if (!d.track) {
      ctx.addIssue({
        code: 'custom',
        path: ['track'],
        message: `${d.role === 'student' ? 'Students' : 'Instructors'} must have a track`,
      })
    }
  })

export const createUser = createServerFn({ method: 'POST' })
  .middleware([adminOnly])
  .validator(userFormSchema)
  .handler(async ({ data }) => {
    const existing = await db.query.user.findFirst({
      where: eq(user.email, data.email),
      columns: { id: true },
    })
    if (existing) throw new Error('VALIDATION: a user with that email already exists')

    let slug: string | null = null
    if (data.role === 'student') {
      slug = uniqueSlug(data.name, await takenSlugs())
    }

    const [row] = await db
      .insert(user)
      .values({
        name: data.name,
        email: data.email,
        role: data.role,
        track: data.role === 'admin' ? null : (data.track ?? null),
        slug,
        emailVerified: false,
        isActive: true,
      })
      .returning({ id: user.id, slug: user.slug })
    return { id: row.id, slug: row.slug }
  })

export const updateUser = createServerFn({ method: 'POST' })
  .middleware([adminOnly])
  .validator(
    z.object({
      id: z.string().min(1),
      name: z.string().trim().min(1).max(120).optional(),
      email: z.string().trim().toLowerCase().pipe(z.email('Enter a valid email address')).optional(),
      role: z.enum(ROLES).optional(),
      track: z.enum(TRACKS).nullish(),
    }),
  )
  .handler(async ({ data }) => {
    const current = await db.query.user.findFirst({ where: eq(user.id, data.id) })
    if (!current) throw new Error('VALIDATION: user not found')

    const role: Role = data.role ?? current.role
    let track: Track | null = data.track !== undefined ? (data.track ?? null) : current.track

    // Mirror the create refinement.
    if (role === 'admin') {
      track = null
    } else if (!track) {
      throw new Error(
        `VALIDATION: ${role === 'student' ? 'students' : 'instructors'} must have a track`,
      )
    }

    if (data.email && data.email !== current.email) {
      const dupe = await db.query.user.findFirst({
        where: and(eq(user.email, data.email), ne(user.id, current.id)),
        columns: { id: true },
      })
      if (dupe) throw new Error('VALIDATION: a user with that email already exists')
    }

    // Public URLs are permanent: only ever MINT a slug for a student who lacks
    // one; never null-out or rewrite an existing slug.
    let slug = current.slug
    if (role === 'student' && !slug) {
      slug = uniqueSlug(data.name ?? current.name, await takenSlugs())
    }

    await db
      .update(user)
      .set({
        name: data.name ?? current.name,
        email: data.email ?? current.email,
        role,
        track,
        slug,
        updatedAt: new Date(),
      })
      .where(eq(user.id, current.id))
    return { ok: true, slug }
  })

export const setUserActive = createServerFn({ method: 'POST' })
  .middleware([adminOnly])
  .validator(z.object({ id: z.string().min(1), isActive: z.boolean() }))
  .handler(async ({ data, context }) => {
    if (!data.isActive && data.id === context.user.id) {
      throw new Error('VALIDATION: you cannot deactivate your own account')
    }
    const target = await db.query.user.findFirst({
      where: eq(user.id, data.id),
      columns: { id: true },
    })
    if (!target) throw new Error('VALIDATION: user not found')

    await db
      .update(user)
      .set({ isActive: data.isActive, updatedAt: new Date() })
      .where(eq(user.id, data.id))

    // Deactivated accounts are treated as signed out (resolveSessionUser already
    // returns null for them); wipe their sessions so it takes effect immediately.
    if (!data.isActive) {
      await db.delete(session).where(eq(session.userId, data.id))
    }
    return { ok: true }
  })

/* ------------------------------------------------------------------ *
 * CSV import — bulk-create users from a controlled 4-column format.
 * ------------------------------------------------------------------ */

/** Minimal RFC-4180-ish parser: quoted fields, escaped "" quotes, CRLF/LF. */
function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let inQuotes = false
  let i = 0

  const endField = () => {
    row.push(field)
    field = ''
  }
  const endRow = () => {
    endField()
    rows.push(row)
    row = []
  }

  while (i < text.length) {
    const c = text[i]
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"'
          i += 2
          continue
        }
        inQuotes = false
        i += 1
        continue
      }
      field += c
      i += 1
      continue
    }
    if (c === '"') {
      inQuotes = true
      i += 1
      continue
    }
    if (c === ',') {
      endField()
      i += 1
      continue
    }
    if (c === '\r') {
      i += 1
      continue
    }
    if (c === '\n') {
      endRow()
      i += 1
      continue
    }
    field += c
    i += 1
  }
  // Trailing field/row (file that doesn't end in a newline).
  if (field.length > 0 || row.length > 0) endRow()
  return rows
}

const csvRowSchema = z
  .object({
    name: z.string().min(1, 'missing name').max(120, 'name too long'),
    email: z.email('invalid email'),
    role: z.string(),
    track: z.string().optional(),
  })
  .superRefine((d, ctx) => {
    if (!ROLES.includes(d.role as Role)) {
      ctx.addIssue({ code: 'custom', path: ['role'], message: `invalid role "${d.role}"` })
      return
    }
    const track = d.track && d.track.length > 0 ? d.track : undefined
    if (d.role === 'admin') {
      if (track) ctx.addIssue({ code: 'custom', path: ['track'], message: 'admins must not have a track' })
    } else if (!track) {
      ctx.addIssue({ code: 'custom', path: ['track'], message: 'missing track' })
    } else if (!TRACKS.includes(track as Track)) {
      ctx.addIssue({ code: 'custom', path: ['track'], message: `invalid track "${track}"` })
    }
  })

export const importUsersCsv = createServerFn({ method: 'POST' })
  .middleware([adminOnly])
  .validator(
    z.object({
      csv: z
        .string()
        .min(1, 'Paste or upload a CSV')
        .max(200 * 1024, 'CSV must be 200KB or smaller'),
    }),
  )
  .handler(async ({ data }) => {
    const rows = parseCsv(data.csv)
    const header = (rows[0] ?? []).map((c) => c.trim().toLowerCase())
    const expected = ['name', 'email', 'role', 'track']
    if (header.length < 4 || expected.some((h, idx) => header[idx] !== h)) {
      throw new Error('VALIDATION: header row must be exactly: name,email,role,track')
    }

    const existingEmails = new Set(
      (await db.select({ email: user.email }).from(user)).map((e) => e.email.toLowerCase()),
    )
    const taken = await takenSlugs()

    const toInsert: (typeof user.$inferInsert)[] = []
    const skipped: { line: number; email?: string; reason: string }[] = []

    for (let r = 1; r < rows.length; r++) {
      const line = r + 1 // 1-based line number in the source file
      const cells = rows[r]
      if (!cells || cells.every((c) => c.trim() === '')) continue // blank line

      const raw = {
        name: (cells[0] ?? '').trim(),
        email: (cells[1] ?? '').trim().toLowerCase(),
        role: (cells[2] ?? '').trim().toLowerCase(),
        track: (cells[3] ?? '').trim(),
      }

      const parsed = csvRowSchema.safeParse(raw)
      if (!parsed.success) {
        skipped.push({
          line,
          email: raw.email || undefined,
          reason: parsed.error.issues[0]?.message ?? 'invalid row',
        })
        continue
      }

      if (existingEmails.has(raw.email)) {
        skipped.push({ line, email: raw.email, reason: 'duplicate email' })
        continue
      }
      existingEmails.add(raw.email) // also dedupes repeats within the same file

      const role = raw.role as Role
      const track = raw.track.length > 0 ? (raw.track as Track) : null
      const slug = role === 'student' ? uniqueSlug(raw.name, taken) : null
      toInsert.push({
        name: raw.name,
        email: raw.email,
        role,
        track: role === 'admin' ? null : track,
        slug,
        emailVerified: false,
        isActive: true,
      })
    }

    if (toInsert.length > 0) {
      await db.transaction(async (tx) => {
        for (const u of toInsert) await tx.insert(user).values(u)
      })
    }

    return { created: toInsert.length, skipped }
  })

/* ------------------------------------------------------------------ *
 * Invites — mint a magic-link sign-in email per selected user.
 * ------------------------------------------------------------------ */

export const sendInvites = createServerFn({ method: 'POST' })
  .middleware([adminOnly])
  .validator(
    z.object({
      userIds: z.array(z.string().min(1)).min(1, 'Select at least one user').max(120),
    }),
  )
  .handler(async ({ data }) => {
    const { auth } = await import('#/lib/auth/auth.server.ts')
    const { getRequest } = await import('@tanstack/react-start/server')
    const headers = getRequest().headers

    const targets = await db
      .select({ id: user.id, email: user.email, isActive: user.isActive })
      .from(user)
      .where(inArray(user.id, data.userIds))
    const byId = new Map(targets.map((t) => [t.id, t]))

    let sent = 0
    const failed: { email: string; reason: string }[] = []

    for (const id of data.userIds) {
      const target = byId.get(id)
      if (!target) {
        failed.push({ email: id, reason: 'user not found' })
        continue
      }
      if (!target.isActive) {
        failed.push({ email: target.email, reason: 'account is deactivated' })
        continue
      }
      try {
        // Triggers the magic-link plugin's sendMagicLink → sendEmail (console
        // driver prints the link to the dev terminal).
        await auth.api.signInMagicLink({
          body: { email: target.email, callbackURL: '/dashboard' },
          headers,
        })
        sent += 1
      } catch (e) {
        failed.push({ email: target.email, reason: e instanceof Error ? e.message : 'failed to send' })
      }
    }

    return { sent, failed }
  })

/* ------------------------------------------------------------------ *
 * Badge types — create / update / delete (delete blocked once awarded).
 * ------------------------------------------------------------------ */

const iconField = z
  .string()
  .trim()
  .refine((s) => {
    const len = [...s].length
    return len >= 1 && len <= 4
  }, 'Icon must be 1–4 characters (an emoji)')

export const createBadgeType = createServerFn({ method: 'POST' })
  .middleware([adminOnly])
  .validator(
    z.object({
      name: z.string().trim().min(1, 'Name is required').max(40, 'Name must be 40 characters or fewer'),
      icon: iconField,
      description: z
        .string()
        .trim()
        .min(1, 'Description is required')
        .max(200, 'Description must be 200 characters or fewer'),
    }),
  )
  .handler(async ({ data }) => {
    const dupe = await db.query.badgeTypes.findFirst({
      where: eq(badgeTypes.name, data.name),
      columns: { id: true },
    })
    if (dupe) throw new Error('VALIDATION: a badge type with that name already exists')
    const [row] = await db
      .insert(badgeTypes)
      .values({ name: data.name, icon: data.icon, description: data.description })
      .returning({ id: badgeTypes.id })
    return { id: row.id }
  })

export const updateBadgeType = createServerFn({ method: 'POST' })
  .middleware([adminOnly])
  .validator(
    z.object({
      id: z.string().min(1),
      name: z.string().trim().min(1).max(40).optional(),
      icon: iconField.optional(),
      description: z.string().trim().min(1).max(200).optional(),
    }),
  )
  .handler(async ({ data }) => {
    const current = await db.query.badgeTypes.findFirst({
      where: eq(badgeTypes.id, data.id),
      columns: { id: true },
    })
    if (!current) throw new Error('VALIDATION: badge type not found')

    if (data.name) {
      const dupe = await db.query.badgeTypes.findFirst({
        where: and(eq(badgeTypes.name, data.name), ne(badgeTypes.id, data.id)),
        columns: { id: true },
      })
      if (dupe) throw new Error('VALIDATION: a badge type with that name already exists')
    }

    await db
      .update(badgeTypes)
      .set({
        ...(data.name ? { name: data.name } : {}),
        ...(data.icon ? { icon: data.icon } : {}),
        ...(data.description ? { description: data.description } : {}),
      })
      .where(eq(badgeTypes.id, data.id))
    return { ok: true }
  })

export const deleteBadgeType = createServerFn({ method: 'POST' })
  .middleware([adminOnly])
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data }) => {
    const [{ awardCount }] = await db
      .select({ awardCount: sql<number>`count(*)` })
      .from(awardedBadges)
      .where(eq(awardedBadges.badgeTypeId, data.id))
    if (awardCount > 0) {
      throw new Error(
        'VALIDATION: this badge type has already been awarded and cannot be deleted',
      )
    }
    await db.delete(badgeTypes).where(eq(badgeTypes.id, data.id))
    return { ok: true }
  })
