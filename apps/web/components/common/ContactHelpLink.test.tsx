import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ContactHelpLink } from './ContactHelpLink'
import * as feedbackApi from '@/lib/feedback-api'
import { clearDiagnosticErrors, recordDiagnosticError } from '@/lib/feedback-diagnostics'

vi.mock('@/lib/feedback-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/feedback-api')>()
  return {
    ...actual,
    submitFeedback: vi.fn(),
  }
})

describe('ContactHelpLink & FeedbackDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    clearDiagnosticErrors()
  })

  it('renders a dialog trigger button instead of a mailto link', () => {
    render(<ContactHelpLink label="Need Help?" />)

    const trigger = screen.getByRole('button', { name: /need help\?/i })
    expect(trigger).toBeInTheDocument()
    expect(
      screen.queryByRole('link', { name: /dk24consortium@gmail\.com/i }),
    ).not.toBeInTheDocument()
  })

  it('opens the simplified feedback dialog, attaches diagnostics, and routes to the internal portal', async () => {
    recordDiagnosticError('api', 'Profile update failed', 'PATCH /api/student/profile -> 500')

    vi.mocked(feedbackApi.submitFeedback).mockResolvedValue({
      id: 'abcd1234-5678-4999-8888-1234567890ab',
      category: 'verification_issue',
      severity: 'medium',
      status: 'open',
      createdAt: '2026-12-05T08:00:00.000Z',
    })

    render(<ContactHelpLink label="Need Help?" userEmail="student@college.edu" />)

    fireEvent.click(screen.getByRole('button', { name: /need help\?/i }))

    expect(await screen.findByRole('heading', { name: /send feedback/i })).toBeInTheDocument()

    // Signed-in users do not see their own email or diagnostics toggle; DK24's support email is shown instead
    expect(screen.queryByLabelText(/email \(optional\)/i)).not.toBeInTheDocument()
    expect(screen.queryByText('student@college.edu')).not.toBeInTheDocument()
    expect(screen.queryByLabelText(/include page & error diagnostics/i)).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'dk24consortium@gmail.com' })).toHaveAttribute(
      'href',
      'mailto:dk24consortium@gmail.com',
    )

    // Select topic and enter message
    fireEvent.click(screen.getByRole('button', { name: /verification/i }))
    fireEvent.change(screen.getByLabelText(/what happened\?/i), {
      target: { value: 'Entered 4SO21CS001 and clicked submit, got an unexpected error.' },
    })

    fireEvent.click(screen.getByRole('button', { name: /^send$/i }))

    await waitFor(() => {
      expect(feedbackApi.submitFeedback).toHaveBeenCalledWith(
        expect.objectContaining({
          category: 'verification_issue',
          severity: 'medium',
          subject: 'Entered 4SO21CS001 and clicked submit, got an unexpected error.',
          description: 'Entered 4SO21CS001 and clicked submit, got an unexpected error.',
          reporterEmail: undefined,
          diagnostics: expect.objectContaining({
            recentErrors: [
              expect.objectContaining({
                source: 'api',
                message: 'Profile update failed',
                detail: 'PATCH /api/student/profile -> 500',
              }),
            ],
          }),
        }),
      )
    })

    expect(await screen.findByText(/thanks — we got it/i)).toBeInTheDocument()
    expect(screen.getByText('#ABCD1234')).toBeInTheDocument()
  })

  it('shows optional email field for unauthenticated users', async () => {
    vi.mocked(feedbackApi.submitFeedback).mockResolvedValue({
      id: '11111111-2222-4333-8444-555555555555',
      category: 'bug',
      severity: 'medium',
      status: 'open',
      createdAt: '2026-12-05T08:00:00.000Z',
    })

    render(<ContactHelpLink label="Need Help?" />)

    fireEvent.click(screen.getByRole('button', { name: /need help\?/i }))

    const emailInput = await screen.findByLabelText(/email \(optional\)/i)
    fireEvent.change(emailInput, { target: { value: 'visitor@college.edu' } })

    fireEvent.change(screen.getByLabelText(/what happened\?/i), {
      target: { value: 'The sign-in button did not redirect on Safari.' },
    })

    fireEvent.click(screen.getByRole('button', { name: /^send$/i }))

    await waitFor(() => {
      expect(feedbackApi.submitFeedback).toHaveBeenCalledWith(
        expect.objectContaining({
          reporterEmail: 'visitor@college.edu',
        }),
      )
    })
  })
})
