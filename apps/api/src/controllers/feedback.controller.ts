import { and, desc, eq, ilike, inArray, or, sql, type SQL } from 'drizzle-orm'
import { feedbackReports, users } from '@repo/db'
import type { Database, FeedbackReport } from '@repo/db'
import type { AuthUser } from '../middleware/auth.js'

// ==========================================
// TYPES
// ==========================================

export type FeedbackCategory =
  'bug' | 'feature_request' | 'account_issue' | 'verification_issue' | 'other'

export type FeedbackSeverity = 'low' | 'medium' | 'high' | 'critical'

export type FeedbackStatus = 'open' | 'investigating' | 'resolved' | 'dismissed'

export interface SubmitFeedbackInput {
  category: FeedbackCategory
  severity: FeedbackSeverity
  subject?: string
  description: string
  reporterEmail?: string
  reporterName?: string
  pageUrl?: string
  diagnostics?: Record<string, unknown>
}

export interface ListFeedbackFilters {
  status?: FeedbackStatus
  category?: FeedbackCategory
  severity?: FeedbackSeverity
  q?: string
  limit?: number
  offset?: number
}

export interface UpdateFeedbackInput {
  status?: FeedbackStatus
  severity?: FeedbackSeverity
  adminNotes?: string | null
}

export interface FeedbackStatusCounts {
  total: number
  open: number
  investigating: number
  resolved: number
  dismissed: number
}

export interface FeedbackReportItem extends FeedbackReport {
  resolvedByUser?: {
    id: string
    fullName: string
    email: string
  } | null
}

export interface FeedbackListResult {
  items: FeedbackReportItem[]
  counts: FeedbackStatusCounts
}

export type FeedbackUpdateResult =
  { ok: true; report: FeedbackReportItem } | { ok: false; reason: 'not_found' }

// ==========================================
// HELPERS
// ==========================================

async function attachResolvers(
  db: Database,
  rows: FeedbackReport[],
): Promise<FeedbackReportItem[]> {
  const resolverIds = Array.from(
    new Set(rows.map((r) => r.resolvedBy).filter((id): id is string => Boolean(id))),
  )

  if (resolverIds.length === 0) {
    return rows.map((row) => ({ ...row, resolvedByUser: null }))
  }

  const resolverRows = await db
    .select({
      id: users.id,
      fullName: users.fullName,
      email: users.email,
    })
    .from(users)
    .where(inArray(users.id, resolverIds))

  const resolverMap = new Map(resolverRows.map((u) => [u.id, u]))

  return rows.map((row) => ({
    ...row,
    resolvedByUser: row.resolvedBy ? (resolverMap.get(row.resolvedBy) ?? null) : null,
  }))
}

// ==========================================
// PUBLIC SUBMISSION
// ==========================================

/**
 * Records a user-submitted feedback or issue report along with client diagnostic metadata.
 * Works for both authenticated users and unauthenticated visitors (e.g. on `/login`).
 */
export async function submitFeedback(
  db: Database,
  authUser: AuthUser | undefined,
  input: SubmitFeedbackInput,
): Promise<FeedbackReport> {
  let linkedUserId: string | null = null
  let resolvedEmail = input.reporterEmail?.trim() || null
  let resolvedName = input.reporterName?.trim() || null
  let resolvedRole = 'anonymous'

  if (authUser) {
    const [existingUser] = await db
      .select({
        id: users.id,
        email: users.email,
        fullName: users.fullName,
        roles: users.roles,
      })
      .from(users)
      .where(eq(users.id, authUser.id))
      .limit(1)

    if (existingUser) {
      linkedUserId = existingUser.id
      resolvedEmail = resolvedEmail || existingUser.email
      resolvedName = resolvedName || existingUser.fullName
      resolvedRole = existingUser.roles.length > 0 ? existingUser.roles.join(', ') : 'authenticated'
    } else {
      // Auth token is valid even if user hasn't synced a domain user row yet.
      resolvedEmail = resolvedEmail || authUser.email
      resolvedName = resolvedName || authUser.name || null
      resolvedRole = 'authenticated'
    }
  }

  const sanitizedDiagnostics: Record<string, unknown> = {
    ...(input.diagnostics ?? {}),
    receivedAt: new Date().toISOString(),
  }

  const trimmedDescription = input.description.trim()
  const rawSubject = input.subject?.trim()
  const firstLine = trimmedDescription.split(/\r?\n/)[0]?.trim() ?? trimmedDescription
  const resolvedSubject =
    rawSubject && rawSubject.length >= 3
      ? rawSubject
      : firstLine.length > 90
        ? `${firstLine.slice(0, 87).trimEnd()}...`
        : firstLine

  const [created] = await db
    .insert(feedbackReports)
    .values({
      userId: linkedUserId,
      reporterEmail: resolvedEmail,
      reporterName: resolvedName,
      reporterRole: resolvedRole,
      category: input.category,
      severity: input.severity,
      subject: resolvedSubject,
      description: trimmedDescription,
      pageUrl: input.pageUrl?.trim() || null,
      diagnostics: sanitizedDiagnostics,
    })
    .returning()

  if (!created) {
    throw new Error('Failed to save feedback report')
  }

  return created
}

// ==========================================
// INTERNAL DIAGNOSTIC PORTAL (CORE ADMIN)
// ==========================================

/**
 * Lists feedback reports with optional filters, search, and overall status counts
 * for the internal core-admin diagnostics portal.
 */
export async function listFeedbackReports(
  db: Database,
  filters: ListFeedbackFilters = {},
): Promise<FeedbackListResult> {
  const limit = Math.min(Math.max(filters.limit ?? 50, 1), 100)
  const offset = Math.max(filters.offset ?? 0, 0)

  const conditions: SQL[] = []

  if (filters.status) {
    conditions.push(eq(feedbackReports.status, filters.status))
  }
  if (filters.category) {
    conditions.push(eq(feedbackReports.category, filters.category))
  }
  if (filters.severity) {
    conditions.push(eq(feedbackReports.severity, filters.severity))
  }
  if (filters.q && filters.q.trim()) {
    const pattern = `%${filters.q.trim()}%`
    const searchClause = or(
      ilike(feedbackReports.subject, pattern),
      ilike(feedbackReports.description, pattern),
      ilike(feedbackReports.reporterEmail, pattern),
      ilike(feedbackReports.reporterName, pattern),
      ilike(feedbackReports.pageUrl, pattern),
      sql`${feedbackReports.id}::text ILIKE ${pattern}`,
    )
    if (searchClause) {
      conditions.push(searchClause)
    }
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined

  const [rows, countRows] = await Promise.all([
    db
      .select()
      .from(feedbackReports)
      .where(whereClause)
      .orderBy(desc(feedbackReports.createdAt))
      .limit(limit)
      .offset(offset),
    db
      .select({
        status: feedbackReports.status,
        count: sql<number>`count(*)::int`,
      })
      .from(feedbackReports)
      .groupBy(feedbackReports.status),
  ])

  const counts: FeedbackStatusCounts = {
    total: 0,
    open: 0,
    investigating: 0,
    resolved: 0,
    dismissed: 0,
  }

  for (const row of countRows) {
    const status = row.status as FeedbackStatus
    const count = Number(row.count)
    if (status in counts) {
      counts[status] = count
      counts.total += count
    }
  }

  const items = await attachResolvers(db, rows)
  return { items, counts }
}

/**
 * Retrieves a single feedback report with full diagnostic details.
 */
export async function getFeedbackReportById(
  db: Database,
  id: string,
): Promise<FeedbackReportItem | null> {
  const [row] = await db.select().from(feedbackReports).where(eq(feedbackReports.id, id)).limit(1)

  if (!row) {
    return null
  }

  const [enriched] = await attachResolvers(db, [row])
  return enriched ?? null
}

/**
 * Updates triage status, severity, or internal diagnostic notes on a feedback report.
 */
export async function updateFeedbackReport(
  db: Database,
  id: string,
  adminUserId: string,
  input: UpdateFeedbackInput,
): Promise<FeedbackUpdateResult> {
  const [existing] = await db
    .select()
    .from(feedbackReports)
    .where(eq(feedbackReports.id, id))
    .limit(1)

  if (!existing) {
    return { ok: false, reason: 'not_found' }
  }

  const now = new Date()
  const nextStatus = input.status ?? existing.status
  const isTerminal = nextStatus === 'resolved' || nextStatus === 'dismissed'

  const updateFields: Partial<typeof feedbackReports.$inferInsert> = {
    updatedAt: now,
  }

  if (input.status !== undefined) {
    updateFields.status = input.status
    if (isTerminal) {
      updateFields.resolvedBy = adminUserId
      updateFields.resolvedAt = existing.resolvedAt ?? now
    } else {
      updateFields.resolvedBy = null
      updateFields.resolvedAt = null
    }
  }

  if (input.severity !== undefined) {
    updateFields.severity = input.severity
  }

  if (input.adminNotes !== undefined) {
    updateFields.adminNotes = input.adminNotes === null ? null : input.adminNotes.trim() || null
  }

  const [updated] = await db
    .update(feedbackReports)
    .set(updateFields)
    .where(eq(feedbackReports.id, id))
    .returning()

  if (!updated) {
    return { ok: false, reason: 'not_found' }
  }

  const [enriched] = await attachResolvers(db, [updated])
  return { ok: true, report: enriched ?? { ...updated, resolvedByUser: null } }
}
