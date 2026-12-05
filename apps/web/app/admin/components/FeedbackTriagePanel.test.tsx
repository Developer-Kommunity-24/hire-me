import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Providers } from '@/app/providers'
import { FeedbackTriagePanel } from './FeedbackTriagePanel'
import * as feedbackApi from '@/lib/feedback-api'

vi.mock('@/lib/feedback-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/feedback-api')>()
  return {
    ...actual,
    fetchAdminFeedback: vi.fn(),
    updateAdminFeedback: vi.fn(),
  }
})

const sampleItems: feedbackApi.FeedbackReportItem[] = [
  {
    id: 'aaaa1111-2222-4333-8444-555555555555',
    userId: 'u-1',
    reporterEmail: 'aarav@college.edu',
    reporterName: 'Aarav Sharma',
    reporterRole: 'student',
    category: 'bug',
    severity: 'critical',
    subject: 'Cannot save student profile',
    description: 'Clicking save throws an internal server error after adding GitHub URL.',
    pageUrl: 'https://hire-me.test/student/profile/edit',
    diagnostics: {
      pathname: '/student/profile/edit',
      search: '',
      viewport: '1440x900',
      timezone: 'Asia/Kolkata',
      online: true,
      userAgent: 'Mozilla/5.0 TestBrowser',
      recentErrors: [
        {
          source: 'api',
          message: 'Validation failed on githubUrl',
          detail: 'PUT /api/student/profile -> 400',
          timestamp: '2026-12-05T07:59:00.000Z',
        },
      ],
    },
    status: 'open',
    adminNotes: null,
    resolvedBy: null,
    resolvedAt: null,
    resolvedByUser: null,
    createdAt: '2026-12-05T08:00:00.000Z',
    updatedAt: '2026-12-05T08:00:00.000Z',
  },
  {
    id: 'bbbb2222-3333-4444-8555-666666666666',
    userId: null,
    reporterEmail: 'recruiter@company.com',
    reporterName: null,
    reporterRole: 'anonymous',
    category: 'account_issue',
    severity: 'medium',
    subject: 'Login redirect question',
    description: 'Unsure which account to choose after Google sign-in.',
    pageUrl: 'https://hire-me.test/login',
    diagnostics: {
      pathname: '/login',
      viewport: '390x844',
      recentErrors: [],
    },
    status: 'resolved',
    adminNotes: 'Clarified role selection copy.',
    resolvedBy: 'admin-1',
    resolvedAt: '2026-12-05T09:00:00.000Z',
    resolvedByUser: {
      id: 'admin-1',
      fullName: 'Core Admin',
      email: 'admin@dk24.org',
    },
    createdAt: '2026-12-05T06:00:00.000Z',
    updatedAt: '2026-12-05T09:00:00.000Z',
  },
]

function renderPanel() {
  return render(
    <Providers>
      <FeedbackTriagePanel />
    </Providers>,
  )
}

describe('FeedbackTriagePanel', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(feedbackApi.fetchAdminFeedback).mockResolvedValue({
      items: sampleItems,
      counts: {
        total: 2,
        open: 1,
        investigating: 0,
        resolved: 1,
        dismissed: 0,
      },
    })
  })

  it('displays queue items and diagnostic telemetry for the selected issue', async () => {
    renderPanel()

    expect(await screen.findByText('Incoming Queue (2)')).toBeInTheDocument()
    expect(screen.getAllByText('#AAAA1111').length).toBeGreaterThan(0)
    expect(screen.getByText('Aarav Sharma')).toBeInTheDocument()
    expect(screen.getByText('1440x900')).toBeInTheDocument()
    expect(screen.getByText('Validation failed on githubUrl')).toBeInTheDocument()
    expect(screen.getByText('PUT /api/student/profile -> 400')).toBeInTheDocument()

    // Toggle raw JSON view
    fireEvent.click(screen.getByRole('button', { name: /view raw json/i }))
    expect(screen.getByRole('button', { name: /hide raw json/i })).toBeInTheDocument()
    expect(screen.getByTestId('raw-diagnostics-json')).toHaveTextContent(
      '"userAgent": "Mozilla/5.0 TestBrowser"',
    )
  })

  it('switches selected report and saves triage status and diagnostic notes', async () => {
    vi.mocked(feedbackApi.updateAdminFeedback).mockResolvedValue({
      ...sampleItems[0]!,
      status: 'investigating',
      adminNotes: 'Reproducing URL validation edge case.',
    })

    renderPanel()

    await screen.findByText('Incoming Queue (2)')

    // Select second report to confirm selection switches
    fireEvent.click(screen.getByText('Login redirect question'))
    expect(screen.getAllByText('#BBBB2222').length).toBeGreaterThan(0)
    expect(screen.getByText(/resolved .* by core admin/i)).toBeInTheDocument()

    // Switch back to first report and update triage
    fireEvent.click(screen.getByText('Cannot save student profile'))
    fireEvent.change(screen.getByLabelText(/^status$/i), { target: { value: 'investigating' } })
    fireEvent.change(screen.getByLabelText(/internal diagnostic notes/i), {
      target: { value: 'Reproducing URL validation edge case.' },
    })

    fireEvent.click(screen.getByRole('button', { name: /save triage update/i }))

    await waitFor(() => {
      expect(feedbackApi.updateAdminFeedback).toHaveBeenCalledWith(
        'aaaa1111-2222-4333-8444-555555555555',
        {
          status: 'investigating',
          severity: 'critical',
          adminNotes: 'Reproducing URL validation edge case.',
        },
      )
    })
  })

  it('passes status and search filters to fetchAdminFeedback', async () => {
    renderPanel()

    await screen.findByText('Incoming Queue (2)')

    fireEvent.click(screen.getByRole('button', { name: /^open\s*1$/i }))
    fireEvent.change(screen.getByLabelText(/search feedback reports/i), {
      target: { value: 'github' },
    })

    await waitFor(() => {
      expect(feedbackApi.fetchAdminFeedback).toHaveBeenCalledWith({
        status: 'open',
        q: 'github',
      })
    })
  })
})
