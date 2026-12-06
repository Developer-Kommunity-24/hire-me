import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import RecruiterSidebar from './Sidebar'

const { mockPush, mockRefresh, mockSignOut } = vi.hoisted(() => ({
  mockPush: vi.fn(),
  mockRefresh: vi.fn(),
  mockSignOut: vi.fn(),
}))

vi.mock('next/navigation', () => ({
  usePathname: () => '/dashboard/recruiter',
  useRouter: () => ({
    push: mockPush,
    refresh: mockRefresh,
  }),
}))

vi.mock('@/lib/auth/client', () => ({
  authClient: {
    signOut: mockSignOut,
  },
}))

vi.mock('@/lib/hooks/use-auth', () => ({
  useAuth: () => ({
    user: {
      id: 'rec-1',
      name: 'Recruiter User',
      email: 'recruiter@acme.com',
      roles: ['recruiter'],
    },
    isLoading: false,
  }),
}))

describe('Recruiter Sidebar', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockSignOut.mockResolvedValue({ data: { success: true }, error: null })
  })

  it('signs out and redirects to /login when Logout is clicked', async () => {
    render(<RecruiterSidebar />)

    const logoutButton = screen.getByRole('button', { name: /Logout/i })
    expect(logoutButton).toBeInTheDocument()

    fireEvent.click(logoutButton)

    await waitFor(() => {
      expect(mockSignOut).toHaveBeenCalledTimes(1)
    })
    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/login')
    })
    expect(mockRefresh).toHaveBeenCalledTimes(1)
  })
})
