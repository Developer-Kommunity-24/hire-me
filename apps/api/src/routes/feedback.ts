import { Hono } from 'hono'
import { zValidator } from '@hono/zod-validator'
import { z } from 'zod'
import {
  getFeedbackReportById,
  listFeedbackReports,
  submitFeedback,
  updateFeedbackReport,
} from '../controllers/feedback.controller.js'
import { requireAuth } from '../middleware/auth.js'
import { optionalAuth } from '../middleware/optional-auth.js'
import { requireCoreAdmin } from '../middleware/core-admin.js'
import type { AuthVariables } from '../middleware/auth.js'
import type { OptionalAuthVariables } from '../middleware/optional-auth.js'
import type { DbVariables } from '../middleware/db.js'

// ==========================================
// TYPES
// ==========================================

type PublicFeedbackEnv = {
  Bindings: { DATABASE_URL: string; NEON_AUTH_BASE_URL: string }
  Variables: DbVariables & OptionalAuthVariables
}

type AdminFeedbackEnv = {
  Bindings: { DATABASE_URL: string; NEON_AUTH_BASE_URL: string }
  Variables: DbVariables & AuthVariables
}

// ==========================================
// VALIDATION
// ==========================================

const categoryValues = [
  'bug',
  'feature_request',
  'account_issue',
  'verification_issue',
  'other',
] as const

const severityValues = ['low', 'medium', 'high', 'critical'] as const

const statusValues = ['open', 'investigating', 'resolved', 'dismissed'] as const

const submitFeedbackSchema = z.object({
  category: z.enum(categoryValues),
  severity: z.enum(severityValues).default('medium'),
  subject: z
    .string()
    .trim()
    .min(3, 'Please provide a brief summary (at least 3 characters)')
    .max(200, 'Summary must be 200 characters or fewer')
    .optional(),
  description: z
    .string()
    .trim()
    .min(10, 'Please describe the issue or feedback (at least 10 characters)')
    .max(5000, 'Description must be 5000 characters or fewer'),
  reporterEmail: z
    .union([z.string().trim().email('Please enter a valid email address').max(320), z.literal('')])
    .optional()
    .transform((val) => (val === '' ? undefined : val)),
  reporterName: z.string().trim().max(120).optional(),
  pageUrl: z.string().trim().max(1000).optional(),
  diagnostics: z.record(z.string(), z.unknown()).optional(),
})

const listFeedbackQuerySchema = z.object({
  status: z.enum(statusValues).optional(),
  category: z.enum(categoryValues).optional(),
  severity: z.enum(severityValues).optional(),
  q: z.string().trim().max(200).optional(),
  limit: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val, 10) : undefined))
    .pipe(z.number().int().positive().max(100).optional()),
  offset: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val, 10) : undefined))
    .pipe(z.number().int().nonnegative().optional()),
})

const updateFeedbackSchema = z
  .object({
    status: z.enum(statusValues).optional(),
    severity: z.enum(severityValues).optional(),
    adminNotes: z.string().max(5000).nullable().optional(),
  })
  .refine(
    (data) =>
      data.status !== undefined || data.severity !== undefined || data.adminNotes !== undefined,
    { message: 'At least one field must be provided' },
  )

const uuidSchema = z.uuid()

// ==========================================
// USER-FACING ROUTER (/api/feedback)
// ==========================================

export const feedbackRouter = new Hono<PublicFeedbackEnv>()

/**
 * POST /api/feedback
 *
 * Submits user feedback or an issue report into the internal diagnostics portal.
 * Accepts both authenticated sessions and unauthenticated visitors (e.g. from `/login`).
 */
feedbackRouter.post('/', optionalAuth, zValidator('json', submitFeedbackSchema), async (c) => {
  const input = c.req.valid('json')
  const created = await submitFeedback(c.var.db, c.var.authUser, input)

  return c.json(
    {
      data: {
        id: created.id,
        category: created.category,
        severity: created.severity,
        status: created.status,
        createdAt: created.createdAt,
      },
    },
    201,
  )
})

// ==========================================
// INTERNAL ADMIN ROUTER (/api/admin/feedback)
// ==========================================

export const adminFeedbackRouter = new Hono<AdminFeedbackEnv>()

adminFeedbackRouter.use('*', requireAuth)
adminFeedbackRouter.use('*', requireCoreAdmin)

/**
 * GET /api/admin/feedback
 *
 * Lists submitted feedback and issue reports with filtering, search, and status counts.
 */
adminFeedbackRouter.get('/', zValidator('query', listFeedbackQuerySchema), async (c) => {
  const query = c.req.valid('query')
  const result = await listFeedbackReports(c.var.db, query)
  return c.json({ data: result })
})

/**
 * GET /api/admin/feedback/:id
 *
 * Fetches full details and client diagnostics for a single feedback report.
 */
adminFeedbackRouter.get('/:id', async (c) => {
  const id = c.req.param('id')

  if (!uuidSchema.safeParse(id).success) {
    return c.json({ error: 'Feedback report not found' }, 404)
  }

  const report = await getFeedbackReportById(c.var.db, id)

  if (!report) {
    return c.json({ error: 'Feedback report not found' }, 404)
  }

  return c.json({ data: report })
})

/**
 * PATCH /api/admin/feedback/:id
 *
 * Updates status, severity, or internal diagnostic notes for a feedback report.
 */
adminFeedbackRouter.patch(
  '/:id',
  async (c, next) => {
    if (!uuidSchema.safeParse(c.req.param('id')).success) {
      return c.json({ error: 'Feedback report not found' }, 404)
    }
    await next()
  },
  zValidator('json', updateFeedbackSchema),
  async (c) => {
    const id = c.req.param('id')
    const input = c.req.valid('json')
    const result = await updateFeedbackReport(c.var.db, id, c.var.authUser.id, input)

    if (!result.ok) {
      return c.json({ error: 'Feedback report not found' }, 404)
    }

    return c.json({ data: result.report })
  },
)
