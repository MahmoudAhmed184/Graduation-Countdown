import { relations } from 'drizzle-orm'
import { index, integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core'

const id = () =>
  text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID())

const createdAt = () =>
  integer('created_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date())

export const TRACKS = ['open_source', 'pd_bi', 'ui_ux'] as const
export type Track = (typeof TRACKS)[number]

export const ROLES = ['admin', 'instructor', 'student'] as const
export type Role = (typeof ROLES)[number]

/**
 * Shaped to stay compatible with Better Auth's core `user` table so the auth
 * phase can adopt it via `additionalFields` without a migration rewrite.
 */
export const user = sqliteTable(
  'user',
  {
    id: id(),
    name: text('name').notNull(),
    email: text('email').notNull().unique(),
    emailVerified: integer('email_verified', { mode: 'boolean' }).notNull().default(false),
    image: text('image'),
    createdAt: createdAt(),
    updatedAt: integer('updated_at', { mode: 'timestamp' })
      .notNull()
      .$defaultFn(() => new Date()),
    role: text('role', { enum: ROLES }).notNull().default('student'),
    track: text('track', { enum: TRACKS }),
    slug: text('slug').unique(),
    bio: text('bio'),
    photoUrl: text('photo_url'),
    isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  },
  (t) => [index('user_track_idx').on(t.track), index('user_role_idx').on(t.role)],
)

/* ---------- Better Auth core tables (drizzle adapter, provider: 'sqlite') ----------
 * Property names match Better Auth's expected field names (camelCase); the
 * physical columns stay snake_case like the rest of the schema. Timestamps use
 * integer 'timestamp' mode so the adapter reads/writes Date objects.
 */
export const session = sqliteTable(
  'session',
  {
    id: id(),
    token: text('token').notNull().unique(),
    expiresAt: integer('expires_at', { mode: 'timestamp' }).notNull(),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    createdAt: createdAt(),
    updatedAt: integer('updated_at', { mode: 'timestamp' })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [index('session_user_idx').on(t.userId)],
)

export const account = sqliteTable(
  'account',
  {
    id: id(),
    accountId: text('account_id').notNull(),
    providerId: text('provider_id').notNull(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    accessToken: text('access_token'),
    refreshToken: text('refresh_token'),
    idToken: text('id_token'),
    accessTokenExpiresAt: integer('access_token_expires_at', { mode: 'timestamp' }),
    refreshTokenExpiresAt: integer('refresh_token_expires_at', { mode: 'timestamp' }),
    scope: text('scope'),
    password: text('password'),
    createdAt: createdAt(),
    updatedAt: integer('updated_at', { mode: 'timestamp' })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [index('account_user_idx').on(t.userId)],
)

export const verification = sqliteTable(
  'verification',
  {
    id: id(),
    identifier: text('identifier').notNull(),
    value: text('value').notNull(),
    expiresAt: integer('expires_at', { mode: 'timestamp' }).notNull(),
    createdAt: createdAt(),
    updatedAt: integer('updated_at', { mode: 'timestamp' })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [index('verification_identifier_idx').on(t.identifier)],
)

export const projects = sqliteTable(
  'projects',
  {
    id: id(),
    studentId: text('student_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    description: text('description').notNull(),
    link: text('link'),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex('projects_student_unique').on(t.studentId)],
)

export const badgeTypes = sqliteTable('badge_types', {
  id: id(),
  name: text('name').notNull().unique(),
  icon: text('icon').notNull(),
  description: text('description').notNull(),
  createdAt: createdAt(),
})

export const awardedBadges = sqliteTable(
  'awarded_badges',
  {
    id: id(),
    badgeTypeId: text('badge_type_id')
      .notNull()
      .references(() => badgeTypes.id, { onDelete: 'cascade' }),
    studentId: text('student_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    awardedBy: text('awarded_by')
      .notNull()
      .references(() => user.id),
    awardedAt: integer('awarded_at', { mode: 'timestamp' })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [
    uniqueIndex('awarded_badges_unique').on(t.badgeTypeId, t.studentId),
    index('awarded_badges_student_idx').on(t.studentId),
  ],
)

export const instructorFeedback = sqliteTable(
  'instructor_feedback',
  {
    id: id(),
    instructorId: text('instructor_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    studentId: text('student_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    message: text('message').notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex('instructor_feedback_unique').on(t.instructorId, t.studentId),
    index('instructor_feedback_student_idx').on(t.studentId),
  ],
)

export const wallOfLoveMessages = sqliteTable(
  'wall_of_love_messages',
  {
    id: id(),
    authorId: text('author_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    recipientId: text('recipient_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    message: text('message').notNull(),
    isPublic: integer('is_public', { mode: 'boolean' }).notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [index('wall_recipient_idx').on(t.recipientId), index('wall_author_idx').on(t.authorId)],
)

export const memories = sqliteTable('memories', {
  id: id(),
  uploadedBy: text('uploaded_by')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  imageUrl: text('image_url').notNull(),
  caption: text('caption').notNull(),
  createdAt: createdAt(),
})

export const siteSettings = sqliteTable('site_settings', {
  id: text('id').primaryKey().default('singleton'),
  graduationDate: integer('graduation_date', { mode: 'timestamp' }).notNull(),
  intakeName: text('intake_name').notNull(),
  welcomeMessage: text('welcome_message').notNull(),
})

/* ---------- relations (nested db.query reads) ---------- */

export const userRelations = relations(user, ({ many, one }) => ({
  project: one(projects, { fields: [user.id], references: [projects.studentId] }),
  badges: many(awardedBadges, { relationName: 'studentBadges' }),
  feedbackReceived: many(instructorFeedback, { relationName: 'feedbackForStudent' }),
  messagesReceived: many(wallOfLoveMessages, { relationName: 'messagesForRecipient' }),
  messagesWritten: many(wallOfLoveMessages, { relationName: 'messagesByAuthor' }),
  memories: many(memories),
}))

export const projectsRelations = relations(projects, ({ one }) => ({
  student: one(user, { fields: [projects.studentId], references: [user.id] }),
}))

export const badgeTypesRelations = relations(badgeTypes, ({ many }) => ({
  awards: many(awardedBadges),
}))

export const awardedBadgesRelations = relations(awardedBadges, ({ one }) => ({
  badgeType: one(badgeTypes, {
    fields: [awardedBadges.badgeTypeId],
    references: [badgeTypes.id],
  }),
  student: one(user, {
    relationName: 'studentBadges',
    fields: [awardedBadges.studentId],
    references: [user.id],
  }),
  awarder: one(user, { fields: [awardedBadges.awardedBy], references: [user.id] }),
}))

export const instructorFeedbackRelations = relations(instructorFeedback, ({ one }) => ({
  instructor: one(user, {
    fields: [instructorFeedback.instructorId],
    references: [user.id],
  }),
  student: one(user, {
    relationName: 'feedbackForStudent',
    fields: [instructorFeedback.studentId],
    references: [user.id],
  }),
}))

export const wallOfLoveMessagesRelations = relations(wallOfLoveMessages, ({ one }) => ({
  author: one(user, {
    relationName: 'messagesByAuthor',
    fields: [wallOfLoveMessages.authorId],
    references: [user.id],
  }),
  recipient: one(user, {
    relationName: 'messagesForRecipient',
    fields: [wallOfLoveMessages.recipientId],
    references: [user.id],
  }),
}))

export const memoriesRelations = relations(memories, ({ one }) => ({
  uploader: one(user, { fields: [memories.uploadedBy], references: [user.id] }),
}))
