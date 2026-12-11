import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import LandingHeader from './LandingHeader'

const { mockUseAuth } = vi.hoisted(() => ({
  mockUseAuth: vi.fn(),
}))

vi.mock('@/lib/hooks/use-auth', () => ({
  useAuth: mockUseAuth,
}))

describe('LandingHeader', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('shows login actions for logged-out visitors', () => {
    mockUseAuth.mockReturnValue({ user: null, isLoading: false })

    render(<LandingHeader />)

    expect(screen.getByRole('link', { name: 'Log in' })).toHaveAttribute('href', '/login')
    expect(screen.getByRole('link', { name: 'Get started' })).toHaveAttribute('href', '/login')
  })

  it('shows dashboard actions for authenticated users with completed accounts', () => {
    mockUseAuth.mockReturnValue({
      user: {
        id: 'student-1',
        name: 'Student',
        email: 'student@example.com',
        roles: ['student'],
        hasAccount: true,
        dashboardUrl: '/student/jobs',
      },
      isLoading: false,
    })

    render(<LandingHeader />)

    expect(screen.queryByRole('link', { name: 'Log in' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Dashboard' })).toHaveAttribute(
      'href',
      '/student/jobs',
    )
    expect(screen.getByRole('link', { name: 'Open dashboard' })).toHaveAttribute(
      'href',
      '/student/jobs',
    )
  })

  it('sends authenticated users with incomplete accounts to setup', () => {
    mockUseAuth.mockReturnValue({
      user: {
        id: 'student-1',
        name: 'Student',
        email: 'student@example.com',
        roles: ['student'],
        hasAccount: false,
        dashboardUrl: '/student',
      },
      isLoading: false,
    })

    render(<LandingHeader />)

    expect(screen.queryByRole('link', { name: 'Log in' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Continue setup' })).toHaveAttribute(
      'href',
      '/student',
    )
  })
})
