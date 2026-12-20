import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { FeedbackDialog } from './FeedbackDialog'
import { ContactHelpLink } from './ContactHelpLink'

const mockUseAuth = vi.fn(() => ({
  user: { email: 'ada@example.com' } as { email: string } | null,
}))
vi.mock('@/lib/hooks/use-auth', () => ({ useAuth: () => mockUseAuth() }))

const mockSubmitFeedback = vi.fn()
vi.mock('@/lib/feedback-api', () => ({
  submitFeedback: (...args: unknown[]) => mockSubmitFeedback(...args),
}))

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

describe('FeedbackDialog', () => {
  beforeEach(() => {
    mockSubmitFeedback.mockReset()
    mockSubmitFeedback.mockResolvedValue(undefined)
    mockUseAuth.mockReturnValue({ user: { email: 'ada@example.com' } })
  })

  it('renders the form and prefills the email for signed-in users', async () => {
    render(<FeedbackDialog open onOpenChange={vi.fn()} />)

    expect(await screen.findByRole('dialog')).toBeInTheDocument()
    expect(screen.getByLabelText('Message')).toBeInTheDocument()
    await waitFor(() => expect(screen.getByLabelText(/email/i)).toHaveValue('ada@example.com'))
  })

  it('does not render anything when closed', () => {
    render(<FeedbackDialog open={false} onOpenChange={vi.fn()} />)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('shows a validation error and does not submit a too-short message', async () => {
    render(<FeedbackDialog open onOpenChange={vi.fn()} />)

    fireEvent.change(await screen.findByLabelText('Message'), { target: { value: 'short' } })
    fireEvent.click(screen.getByRole('button', { name: 'Send feedback' }))

    expect(await screen.findByText(/at least 10 characters/i)).toBeInTheDocument()
    expect(mockSubmitFeedback).not.toHaveBeenCalled()
  })

  it('rejects an invalid email', async () => {
    mockUseAuth.mockReturnValue({ user: null })
    render(<FeedbackDialog open onOpenChange={vi.fn()} />)

    fireEvent.change(await screen.findByLabelText('Message'), {
      target: { value: 'This is a long enough message' },
    })
    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: 'not-an-email' } })
    fireEvent.click(screen.getByRole('button', { name: 'Send feedback' }))

    expect(await screen.findByText('Enter a valid email address')).toBeInTheDocument()
    expect(mockSubmitFeedback).not.toHaveBeenCalled()
  })

  it('submits the payload and shows the success state', async () => {
    render(<FeedbackDialog open onOpenChange={vi.fn()} />)

    fireEvent.change(await screen.findByLabelText('Message'), {
      target: { value: 'The jobs page crashes on filter' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Send feedback' }))

    await waitFor(() =>
      expect(mockSubmitFeedback).toHaveBeenCalledWith(
        expect.objectContaining({
          category: 'bug',
          message: 'The jobs page crashes on filter',
          email: 'ada@example.com',
        }),
      ),
    )
    expect(await screen.findByText('Thanks for your feedback!')).toBeInTheDocument()
  })

  it('omits email from the payload when left blank', async () => {
    mockUseAuth.mockReturnValue({ user: null })
    render(<FeedbackDialog open onOpenChange={vi.fn()} />)

    fireEvent.change(await screen.findByLabelText('Message'), {
      target: { value: 'Would love dark mode support' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Send feedback' }))

    await waitFor(() => expect(mockSubmitFeedback).toHaveBeenCalled())
    expect(mockSubmitFeedback.mock.calls[0]?.[0]?.email).toBeUndefined()
  })

  it('shows an error and keeps the typed message when submission fails', async () => {
    mockSubmitFeedback.mockRejectedValue(new Error('Network down'))
    render(<FeedbackDialog open onOpenChange={vi.fn()} />)

    fireEvent.change(await screen.findByLabelText('Message'), {
      target: { value: 'Something went wrong here' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Send feedback' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(/could not send your feedback/i)
    expect(screen.getByLabelText('Message')).toHaveValue('Something went wrong here')
    expect(screen.queryByText('Thanks for your feedback!')).not.toBeInTheDocument()
  })

  it('calls onOpenChange(false) when Cancel is clicked', async () => {
    const onOpenChange = vi.fn()
    render(<FeedbackDialog open onOpenChange={onOpenChange} />)

    fireEvent.click(await screen.findByRole('button', { name: 'Cancel' }))
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })
})

describe('ContactHelpLink', () => {
  it('keeps the email fallback and opens the feedback dialog', async () => {
    render(<ContactHelpLink />)

    expect(screen.getByText('dk24consortium@gmail.com')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /copy dk24consortium@gmail.com/i }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /send feedback/i }))
    expect(await screen.findByRole('dialog')).toBeInTheDocument()
  })
})
