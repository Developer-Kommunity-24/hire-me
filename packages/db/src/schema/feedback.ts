import { pgTable, uuid, text, jsonb, timestamp, index } from 'drizzle-orm/pg-core'
import { sql } from 'drizzle-orm'
import { feedbackCategoryEnum, feedbackSeverityEnum, feedbackStatusEnum } from './enums'
import { users } from './users'

// ==========================================
// FEEDBACK & ISSUE DIAGNOSTICS
// ==========================================

export const feedbackReports = pgTable(
  'feedback_reports',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    /**
     * Nullable — feedback submitted from unauthenticated pages (e.g. /login)
     * will not have a user row, and records survive user deletion.
     */
    userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
    reporterEmail: text('reporter_email'),
    reporterName: text('reporter_name'),
    reporterRole: text('reporter_role'),
    category: feedbackCategoryEnum('category').notNull().default('bug'),
    severity: feedbackSeverityEnum('severity').notNull().default('medium'),
    subject: text('subject').notNull(),
    description: text('description').notNull(),
    pageUrl: text('page_url'),
    diagnostics: jsonb('diagnostics')
      .notNull()
      .default(sql`'{}'`),
    status: feedbackStatusEnum('status').notNull().default('open'),
    adminNotes: text('admin_notes'),
    resolvedBy: uuid('resolved_by').references(() => users.id, { onDelete: 'set null' }),
    resolvedAt: timestamp('resolved_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .default(sql`now()`),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .default(sql`now()`),
  },
  (table) => [
    index('idx_feedback_reports_status_created').on(table.status, table.createdAt),
    index('idx_feedback_reports_category').on(table.category),
    index('idx_feedback_reports_user').on(table.userId),
  ],
)

export type FeedbackReport = typeof feedbackReports.$inferSelect
export type NewFeedbackReport = typeof feedbackReports.$inferInsert
