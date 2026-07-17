import { createServerFn } from '@tanstack/react-start'
import { and, eq, like, ne } from 'drizzle-orm'
import { z } from 'zod'

import { db } from '#/db/index.ts'
import {
  memories,
  projects,
  user,
  wallOfLoveMessages,
} from '#/db/schema.ts'
import { authMiddleware } from '#/lib/auth/middleware.ts'

/* ------------------------------------------------------------------ *
 * Read: full dashboard payload for the current user.
 * ------------------------------------------------------------------ */

export const getMyDashboard = createServerFn()
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    const me = context.user

    const profile = await db.query.user.findFirst({
      where: eq(user.id, me.id),
      columns: {
        id: true,
        name: true,
        email: true,
        role: true,
        track: true,
        slug: true,
        bio: true,
        photoUrl: true,
      },
      with: {
        project: true,
        messagesReceived: {
          orderBy: (m, { desc: d }) => [d(m.createdAt)],
          with: { author: { columns: { name: true, slug: true, photoUrl: true } } },
        },
        messagesWritten: {
          orderBy: (m, { desc: d }) => [d(m.createdAt)],
          with: { recipient: { columns: { name: true, slug: true, photoUrl: true } } },
        },
        memories: {
          orderBy: (mem, { desc: d }) => [d(mem.createdAt)],
        },
      },
    })

    return profile ?? null
  })

/* ------------------------------------------------------------------ *
 * Profile
 * ------------------------------------------------------------------ */

export const updateMyProfile = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(
    z.object({
      bio: z.string().trim().max(280, 'Bio must be 280 characters or fewer').optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const bio = data.bio && data.bio.length > 0 ? data.bio : null
    await db
      .update(user)
      .set({ bio, updatedAt: new Date() })
      .where(eq(user.id, context.user.id))
    return { bio }
  })

export const uploadProfilePhoto = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator((data: unknown) => {
    if (!(data instanceof FormData)) throw new Error('VALIDATION: expected form data')
    const file = data.get('file')
    if (!(file instanceof File)) throw new Error('VALIDATION: no file provided')
    return { file }
  })
  .handler(async ({ data, context }) => {
    const { saveUpload, deleteUpload } = await import('#/lib/storage/storage.server.ts')

    // Read the previous photo so we can clean up managed uploads afterwards.
    const prev = await db.query.user.findFirst({
      where: eq(user.id, context.user.id),
      columns: { photoUrl: true },
    })

    const { url } = await saveUpload({ kind: 'avatar', file: data.file })
    await db
      .update(user)
      .set({ photoUrl: url, updatedAt: new Date() })
      .where(eq(user.id, context.user.id))

    await deleteUpload(prev?.photoUrl)
    return { photoUrl: url }
  })

/* ------------------------------------------------------------------ *
 * Project (one per student, upsert on unique studentId)
 * ------------------------------------------------------------------ */

const httpUrl = z
  .string()
  .trim()
  .url('Enter a valid URL')
  .refine((u) => /^https?:\/\//i.test(u), 'Link must start with http:// or https://')

export const upsertMyProject = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(
    z.object({
      title: z.string().trim().min(1, 'Title is required').max(80, 'Title must be 80 characters or fewer'),
      description: z
        .string()
        .trim()
        .min(1, 'Description is required')
        .max(500, 'Description must be 500 characters or fewer'),
      link: z.union([httpUrl, z.literal('')]).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const link = data.link && data.link.length > 0 ? data.link : null
    await db
      .insert(projects)
      .values({
        studentId: context.user.id,
        title: data.title,
        description: data.description,
        link,
      })
      .onConflictDoUpdate({
        target: projects.studentId,
        set: { title: data.title, description: data.description, link },
      })
    return { ok: true }
  })

export const deleteMyProject = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    await db.delete(projects).where(eq(projects.studentId, context.user.id))
    return { ok: true }
  })

/* ------------------------------------------------------------------ *
 * Wall of Love
 * ------------------------------------------------------------------ */

export const searchStudents = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(z.object({ q: z.string().trim().max(80) }))
  .handler(async ({ data, context }) => {
    if (data.q.length === 0) return []
    return db
      .select({
        name: user.name,
        slug: user.slug,
        photoUrl: user.photoUrl,
        track: user.track,
      })
      .from(user)
      .where(
        and(
          eq(user.role, 'student'),
          eq(user.isActive, true),
          ne(user.id, context.user.id),
          like(user.name, `%${data.q}%`),
        ),
      )
      .limit(8)
  })

export const createWallMessage = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(
    z.object({
      recipientSlug: z.string().trim().min(1),
      message: z
        .string()
        .trim()
        .min(3, 'Message must be at least 3 characters')
        .max(500, 'Message must be 500 characters or fewer'),
      isPublic: z.boolean(),
    }),
  )
  .handler(async ({ data, context }) => {
    const recipient = await db.query.user.findFirst({
      where: and(
        eq(user.slug, data.recipientSlug),
        eq(user.role, 'student'),
        eq(user.isActive, true),
      ),
      columns: { id: true },
    })
    if (!recipient) throw new Error('VALIDATION: recipient is not an active student')
    if (recipient.id === context.user.id) {
      throw new Error('VALIDATION: you cannot write a message to yourself')
    }

    const [row] = await db
      .insert(wallOfLoveMessages)
      .values({
        authorId: context.user.id,
        recipientId: recipient.id,
        message: data.message,
        isPublic: data.isPublic,
      })
      .returning({ id: wallOfLoveMessages.id })
    return { id: row.id }
  })

export const deleteMyWallMessage = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    const existing = await db.query.wallOfLoveMessages.findFirst({
      where: eq(wallOfLoveMessages.id, data.id),
      columns: { authorId: true },
    })
    if (!existing) throw new Error('VALIDATION: message not found')
    if (existing.authorId !== context.user.id) {
      throw new Error('FORBIDDEN: you can only delete your own messages')
    }
    await db.delete(wallOfLoveMessages).where(eq(wallOfLoveMessages.id, data.id))
    return { ok: true }
  })

/* ------------------------------------------------------------------ *
 * Memories
 * ------------------------------------------------------------------ */

export const uploadMemory = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator((data: unknown) => {
    if (!(data instanceof FormData)) throw new Error('VALIDATION: expected form data')
    const file = data.get('file')
    if (!(file instanceof File)) throw new Error('VALIDATION: no image provided')
    const caption = String(data.get('caption') ?? '').trim()
    if (caption.length < 3 || caption.length > 200) {
      throw new Error('VALIDATION: caption must be between 3 and 200 characters')
    }
    return { file, caption }
  })
  .handler(async ({ data, context }) => {
    const { saveUpload } = await import('#/lib/storage/storage.server.ts')
    const { url } = await saveUpload({ kind: 'memory', file: data.file })
    const [row] = await db
      .insert(memories)
      .values({
        uploadedBy: context.user.id,
        imageUrl: url,
        caption: data.caption,
      })
      .returning({ id: memories.id })
    return { id: row.id, imageUrl: url }
  })

export const deleteMyMemory = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    const existing = await db.query.memories.findFirst({
      where: eq(memories.id, data.id),
      columns: { uploadedBy: true, imageUrl: true },
    })
    if (!existing) throw new Error('VALIDATION: memory not found')
    if (existing.uploadedBy !== context.user.id) {
      throw new Error('FORBIDDEN: you can only delete your own memories')
    }
    await db.delete(memories).where(eq(memories.id, data.id))
    const { deleteUpload } = await import('#/lib/storage/storage.server.ts')
    await deleteUpload(existing.imageUrl)
    return { ok: true }
  })
