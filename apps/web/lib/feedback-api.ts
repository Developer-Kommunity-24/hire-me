import { ApiError, apiFetch } from './api-client'
import type { ClientDiagnostics } from './feedback-diagnostics'

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8787'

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
  diagnostics?: ClientDiagnostics | Record<string, unknown>
}

export interface SubmitFeedbackResult {
  id: string
  category: FeedbackCategory
  severity: FeedbackSeverity
  status: FeedbackStatus
  createdAt: string
}

export interface FeedbackReportItem {
  id: string
  userId: string | null
  reporterEmail: string | null
  reporterName: string | null
  reporterRole: string | null
  category: FeedbackCategory
  severity: FeedbackSeverity
  subject: string
  description: string
  pageUrl: string | null
  diagnostics: Record<string, unknown>
  status: FeedbackStatus
  adminNotes: string | null
  resolvedBy: string | null
  resolvedAt: string | null
  resolvedByUser?: {
    id: string
    fullName: string
    email: string
  } | null
  createdAt: string
  updatedAt: string
}

export interface FeedbackStatusCounts {
  total: number
  open: number
  investigating: number
  resolved: number
  dismissed: number
}

export interface FeedbackListResult {
  items: FeedbackReportItem[]
  counts: FeedbackStatusCounts
}

export interface FetchAdminFeedbackParams {
  status?: FeedbackStatus
  category?: FeedbackCategory
  severity?: FeedbackSeverity
  q?: string
  limit?: number
  offset?: number
}

export interface UpdateAdminFeedbackInput {
  status?: FeedbackStatus
  severity?: FeedbackSeverity
  adminNotes?: string | null
}

export const feedbackQueryKeys = {
  all: ['admin', 'feedback'] as const,
  list: (params: FetchAdminFeedbackParams = {}) => ['admin', 'feedback', 'list', params] as const,
  detail: (id: string) => ['admin', 'feedback', 'detail', id] as const,
}

async function tryFetchToken(): Promise<string | null> {
  try {
    const response = await fetch('/api/auth/token', {
      headers: { accept: 'application/json' },
    })
    if (!response.ok) return null
    const payload: unknown = await response.json()
    if (
      typeof payload === 'object' &&
      payload !== null &&
      'token' in payload &&
      typeof (payload as { token: unknown }).token === 'string'
    ) {
      return (payload as { token: string }).token || null
    }
    return null
  } catch {
    return null
  }
}

/**
 * Submits feedback into the internal diagnostics portal.
 * Automatically attaches the user's bearer token when signed in, and works
 * seamlessly without auth on public pages like `/login`.
 */
export async function submitFeedback(input: SubmitFeedbackInput): Promise<SubmitFeedbackResult> {
  const token = await tryFetchToken()

  const response = await fetch(`${API_BASE_URL}/api/feedback`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(input),
  })

  if (!response.ok) {
    let message = `Could not submit feedback (${response.status})`
    try {
      const errorBody: unknown = await response.json()
      if (
        typeof errorBody === 'object' &&
        errorBody !== null &&
        'error' in errorBody &&
        typeof (errorBody as { error: unknown }).error === 'string'
      ) {
        message = (errorBody as { error: string }).error
      }
    } catch {
      // Keep status-based message
    }
    throw new ApiError(response.status, message)
  }

  const payload = (await response.json()) as { data: SubmitFeedbackResult }
  return payload.data
}

export async function fetchAdminFeedback(
  params: FetchAdminFeedbackParams = {},
): Promise<FeedbackListResult> {
  const searchParams = new URLSearchParams()
  if (params.status) searchParams.set('status', params.status)
  if (params.category) searchParams.set('category', params.category)
  if (params.severity) searchParams.set('severity', params.severity)
  if (params.q?.trim()) searchParams.set('q', params.q.trim())
  if (params.limit !== undefined) searchParams.set('limit', String(params.limit))
  if (params.offset !== undefined) searchParams.set('offset', String(params.offset))

  const qs = searchParams.toString()
  const path = qs ? `/api/admin/feedback?${qs}` : '/api/admin/feedback'
  const { data } = await apiFetch<{ data: FeedbackListResult }>(path)
  return data
}

export async function updateAdminFeedback(
  id: string,
  input: UpdateAdminFeedbackInput,
): Promise<FeedbackReportItem> {
  const { data } = await apiFetch<{ data: FeedbackReportItem }>(
    `/api/admin/feedback/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body: input,
    },
  )
  return data
}
