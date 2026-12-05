import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Context, Next } from 'hono'

const DATABASE_URL = 'postgresql://user:pass@db.test/hireme'
process.env.DATABASE_URL = DATABASE_URL

const { authUser, fakeDb, middlewareState } = vi.hoisted(() => ({
  authUser: {
    id: '11111111-1111-4111-8111-111111111111',
    email: 'ada@example.com',
    name: 'Ada Lovelace',
  },
  fakeDb: {},
  middlewareState: {
    authenticated: true,
    coreAdmin: true,
  },
}))

vi.mock('../middleware/db.ts', () => ({
  dbMiddleware: async (c: Context, next: Next) => {
    c.set('db', fakeDb)
    await next()
  },
}))

vi.mock('../middleware/auth.ts', () => ({
  requireAuth: async (c: Context, next: Next) => {
    if (!middlewareState.authenticated) {
      return c.json({ error: 'Unauthorized' }, 401)
    }
    c.set('authUser', authUser)
    await next()
  },
}))

vi.mock('../middleware/optional-auth.ts', () => ({
  optionalAuth: async (c: Context, next: Next) => {
    if (middlewareState.authenticated) {
      c.set('authUser', authUser)
    }
    await next()
  },
}))

vi.mock('../middleware/core-admin.ts', () => ({
  requireCoreAdmin: async (c: Context, next: Next) => {
    if (!middlewareState.coreAdmin) {
      return c.json({ error: 'Forbidden' }, 403)
    }
    await next()
  },
}))

vi.mock('../controllers/feedback.controller.ts', () => ({
  submitFeedback: vi.fn(),
  listFeedbackReports: vi.fn(),
  getFeedbackReportById: vi.fn(),
  updateFeedbackReport: vi.fn(),
}))

import { app } from '../app.js'
import {
  getFeedbackReportById,
  listFeedbackReports,
  submitFeedback,
  updateFeedbackReport,
  type FeedbackReportItem,
} from '../controllers/feedback.controller.js'

const reportId = '22222222-2222-4222-8222-222222222222'

function makeReport(overrides: Partial<FeedbackReportItem> = {}): FeedbackReportItem {
  return {
    id: reportId,
    userId: authUser.id,
    reporterEmail: authUser.email,
    reporterName: authUser.name,
    reporterRole: 'student',
    category: 'bug',
    severity: 'high',
    subject: 'Resume URL validation fails',
    description: 'Saving my student profile with a Google Drive URL returns an error.',
    pageUrl: 'https://hire-me.test/student/profile/edit',
    diagnostics: { pathname: '/student/profile/edit', viewport: '1440x900' },
    status: 'open',
    adminNotes: null,
    resolvedBy: null,
    resolvedAt: null,
    resolvedByUser: null,
    createdAt: new Date('2026-12-05T07:00:00Z'),
    updatedAt: new Date('2026-12-05T07:00:00Z'),
    ...overrides,
  }
}

function request(path: string, init: RequestInit = {}) {
  return app.request(
    path,
    {
      headers: { 'content-type': 'application/json' },
      ...init,
    },
    { DATABASE_URL },
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  middlewareState.authenticated = true
  middlewareState.coreAdmin = true
})

describe('Public Feedback Submission API (POST /api/feedback)', () => {
  it('accepts feedback from an authenticated user and returns 201', async () => {
    const created = makeReport()
    vi.mocked(submitFeedback).mockResolvedValue(created)

    const res = await request('/api/feedback', {
      method: 'POST',
      body: JSON.stringify({
        category: 'bug',
        severity: 'high',
        subject: 'Resume URL validation fails',
        description: 'Saving my student profile with a Google Drive URL returns an error.',
        pageUrl: 'https://hire-me.test/student/profile/edit',
        diagnostics: { pathname: '/student/profile/edit' },
      }),
    })

    expect(res.status).toBe(201)
    await expect(res.json()).resolves.toMatchObject({
      data: {
        id: reportId,
        category: 'bug',
        severity: 'high',
        status: 'open',
      },
    })
    expect(submitFeedback).toHaveBeenCalledWith(
      expect.anything(),
      authUser,
      expect.objectContaining({
        category: 'bug',
        severity: 'high',
        subject: 'Resume URL validation fails',
      }),
    )
  })

  it('auto-derives subject when omitted and accepts feedback from an unauthenticated visitor', async () => {
    middlewareState.authenticated = false
    const created = makeReport({
      userId: null,
      reporterEmail: 'visitor@college.edu',
      reporterRole: 'anonymous',
    })
    vi.mocked(submitFeedback).mockResolvedValue(created)

    const res = await request('/api/feedback', {
      method: 'POST',
      body: JSON.stringify({
        category: 'account_issue',
        description: 'Clicking Continue with Google redirects back to /login without signing in.',
        reporterEmail: 'visitor@college.edu',
        pageUrl: 'https://hire-me.test/login',
      }),
    })

    expect(res.status).toBe(201)
    expect(submitFeedback).toHaveBeenCalledWith(
      expect.anything(),
      undefined,
      expect.objectContaining({
        category: 'account_issue',
        reporterEmail: 'visitor@college.edu',
      }),
    )
  })

  it('rejects short subject or description with 400', async () => {
    const res = await request('/api/feedback', {
      method: 'POST',
      body: JSON.stringify({
        category: 'bug',
        severity: 'medium',
        subject: 'hi',
        description: 'short',
      }),
    })

    expect(res.status).toBe(400)
    expect(submitFeedback).not.toHaveBeenCalled()
  })

  it('rejects invalid email format when reporterEmail is provided', async () => {
    const res = await request('/api/feedback', {
      method: 'POST',
      body: JSON.stringify({
        category: 'bug',
        severity: 'medium',
        subject: 'Broken button on dashboard',
        description: 'The submit button does nothing when clicked.',
        reporterEmail: 'not-an-email',
      }),
    })

    expect(res.status).toBe(400)
    expect(submitFeedback).not.toHaveBeenCalled()
  })
})

describe('Internal Feedback Diagnostics Portal API (/api/admin/feedback)', () => {
  it('requires authentication and core_admin role to list reports', async () => {
    middlewareState.authenticated = false
    const unauthRes = await request('/api/admin/feedback')
    expect(unauthRes.status).toBe(401)

    middlewareState.authenticated = true
    middlewareState.coreAdmin = false
    const forbiddenRes = await request('/api/admin/feedback')
    expect(forbiddenRes.status).toBe(403)
    expect(listFeedbackReports).not.toHaveBeenCalled()
  })

  it('lists feedback reports with filters and counts for core admins', async () => {
    const report = makeReport()
    vi.mocked(listFeedbackReports).mockResolvedValue({
      items: [report],
      counts: { total: 1, open: 1, investigating: 0, resolved: 0, dismissed: 0 },
    })

    const res = await request('/api/admin/feedback?status=open&category=bug&q=Resume')

    expect(res.status).toBe(200)
    await expect(res.json()).resolves.toMatchObject({
      data: {
        items: [{ id: reportId, subject: 'Resume URL validation fails' }],
        counts: { total: 1, open: 1 },
      },
    })
    expect(listFeedbackReports).toHaveBeenCalledWith(expect.anything(), {
      status: 'open',
      category: 'bug',
      q: 'Resume',
    })
  })

  it('returns 404 for invalid or missing feedback report ID', async () => {
    const badUuidRes = await request('/api/admin/feedback/not-a-uuid')
    expect(badUuidRes.status).toBe(404)
    expect(getFeedbackReportById).not.toHaveBeenCalled()

    vi.mocked(getFeedbackReportById).mockResolvedValue(null)
    const missingRes = await request(`/api/admin/feedback/${reportId}`)
    expect(missingRes.status).toBe(404)
  })

  it('returns full report diagnostics for a valid ID', async () => {
    const report = makeReport()
    vi.mocked(getFeedbackReportById).mockResolvedValue(report)

    const res = await request(`/api/admin/feedback/${reportId}`)
    expect(res.status).toBe(200)
    await expect(res.json()).resolves.toMatchObject({
      data: { id: reportId, diagnostics: { pathname: '/student/profile/edit' } },
    })
  })

  it('updates feedback status and admin diagnostic notes', async () => {
    const updated = makeReport({
      status: 'resolved',
      adminNotes: 'Fixed Drive URL regex in schema.',
      resolvedBy: authUser.id,
      resolvedAt: new Date('2026-12-05T08:00:00Z'),
    })
    vi.mocked(updateFeedbackReport).mockResolvedValue({ ok: true, report: updated })

    const res = await request(`/api/admin/feedback/${reportId}`, {
      method: 'PATCH',
      body: JSON.stringify({
        status: 'resolved',
        adminNotes: 'Fixed Drive URL regex in schema.',
      }),
    })

    expect(res.status).toBe(200)
    await expect(res.json()).resolves.toMatchObject({
      data: {
        id: reportId,
        status: 'resolved',
        adminNotes: 'Fixed Drive URL regex in schema.',
      },
    })
    expect(updateFeedbackReport).toHaveBeenCalledWith(expect.anything(), reportId, authUser.id, {
      status: 'resolved',
      adminNotes: 'Fixed Drive URL regex in schema.',
    })
  })

  it('rejects empty PATCH body with 400', async () => {
    const res = await request(`/api/admin/feedback/${reportId}`, {
      method: 'PATCH',
      body: JSON.stringify({}),
    })

    expect(res.status).toBe(400)
    expect(updateFeedbackReport).not.toHaveBeenCalled()
  })
})
