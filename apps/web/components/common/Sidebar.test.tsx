import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { BriefcaseBusiness, LayoutDashboard, Users } from 'lucide-react'
import Sidebar from './Sidebar'

const { mockUser, mockPathname, mockPush, mockRefresh, mockSignOut } = vi.hoisted(() => ({
  mockUser: vi.fn(),
  mockPathname: vi.fn(() => '/student/jobs'),
  mockPush: vi.fn(),
  mockRefresh: vi.fn(),
  mockSignOut: vi.fn(),
}))

vi.mock('@/lib/auth/client', () => ({
  authClient: {
    signOut: mockSignOut,
  },
}))

vi.mock('@/lib/hooks/use-auth', () => ({
  useAuth: () => mockUser(),
}))

vi.mock('next/navigation', () => ({
  usePathname: () => mockPathname(),
  useRouter: () => ({
    push: mockPush,
    refresh: mockRefresh,
  }),
}))

describe('Sidebar Navigation', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockPathname.mockReturnValue('/student/jobs')
    mockSignOut.mockResolvedValue({ data: { success: true }, error: null })
  })

  it('renders default student navigation items without Student Admin when user is not a club admin', () => {
    mockUser.mockReturnValue({
      user: {
        id: 'u-1',
        name: 'Normal Student',
        email: 'student@example.com',
        roles: ['student'],
      },
      isLoading: false,
    })

    render(<Sidebar />)

    expect(screen.getByText('Job Feed')).toBeInTheDocument()
    expect(screen.getByText('My Applications')).toBeInTheDocument()
    expect(screen.getByText('Profile')).toBeInTheDocument()

    // Student Admin should NOT be present
    expect(screen.queryByText('Student Admin')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Logout/i })).toBeInTheDocument()
  })

  it('renders the extra Student Admin navigation item when super admin has assigned club_admin role', () => {
    mockUser.mockReturnValue({
      user: {
        id: 'u-2',
        name: 'Assigned Student Admin',
        email: 'clubadmin@example.com',
        roles: ['student', 'club_admin'],
      },
      isLoading: false,
    })

    render(<Sidebar />)

    expect(screen.getByText('Job Feed')).toBeInTheDocument()
    expect(screen.getByText('My Applications')).toBeInTheDocument()
    expect(screen.getByText('Profile')).toBeInTheDocument()

    // Student Admin SHOULD be present and link to /student-admin/members
    const studentAdminLink = screen.getByText('Student Admin')
    expect(studentAdminLink).toBeInTheDocument()
    expect(studentAdminLink.closest('a')).toHaveAttribute('href', '/student-admin/members')
  })

  it('renders the Super Admin navigation item when user has core_admin role', () => {
    mockUser.mockReturnValue({
      user: {
        id: 'u-3',
        name: 'Super Admin',
        email: 'super@hire-me.college',
        roles: ['core_admin'],
      },
      isLoading: false,
    })

    render(<Sidebar />)

    const superAdminLink = screen.getByText('Super Admin')
    expect(superAdminLink).toBeInTheDocument()
    expect(superAdminLink.closest('a')).toHaveAttribute('href', '/admin')
  })

  it('only highlights Job Postings and not Dashboard when on /dashboard/recruiter/jobs', () => {
    mockPathname.mockReturnValue('/dashboard/recruiter/jobs')
    mockUser.mockReturnValue({ user: null, isLoading: false })

    const recruiterNav = [
      { label: 'Dashboard', href: '/dashboard/recruiter', icon: LayoutDashboard },
      { label: 'Job Postings', href: '/dashboard/recruiter/jobs', icon: BriefcaseBusiness },
      { label: 'Candidates', href: '/dashboard/recruiter/candidates', icon: Users },
    ]

    render(<Sidebar items={recruiterNav} />)

    const dashboardLink = screen.getByText('Dashboard').closest('a')
    const jobsLink = screen.getByText('Job Postings').closest('a')
    const candidatesLink = screen.getByText('Candidates').closest('a')

    expect(jobsLink).toHaveAttribute('aria-current', 'page')
    expect(dashboardLink).not.toHaveAttribute('aria-current')
    expect(candidatesLink).not.toHaveAttribute('aria-current')
  })

  it('only highlights Candidates and not Dashboard when on /dashboard/recruiter/candidates', () => {
    mockPathname.mockReturnValue('/dashboard/recruiter/candidates')
    mockUser.mockReturnValue({ user: null, isLoading: false })

    const recruiterNav = [
      { label: 'Dashboard', href: '/dashboard/recruiter', icon: LayoutDashboard },
      { label: 'Job Postings', href: '/dashboard/recruiter/jobs', icon: BriefcaseBusiness },
      { label: 'Candidates', href: '/dashboard/recruiter/candidates', icon: Users },
    ]

    render(<Sidebar items={recruiterNav} />)

    const dashboardLink = screen.getByText('Dashboard').closest('a')
    const jobsLink = screen.getByText('Job Postings').closest('a')
    const candidatesLink = screen.getByText('Candidates').closest('a')

    expect(candidatesLink).toHaveAttribute('aria-current', 'page')
    expect(dashboardLink).not.toHaveAttribute('aria-current')
    expect(jobsLink).not.toHaveAttribute('aria-current')
  })

  it('calls authClient.signOut, clears query cache, and redirects to /login on Logout', async () => {
    mockUser.mockReturnValue({
      user: {
        id: 'u-1',
        name: 'Normal Student',
        email: 'student@example.com',
        roles: ['student'],
      },
      isLoading: false,
    })

    const queryClient = new QueryClient()
    queryClient.setQueryData(['onboarding', 'currentUser'], { id: 'u-1', roles: ['student'] })

    render(
      <QueryClientProvider client={queryClient}>
        <Sidebar />
      </QueryClientProvider>,
    )

    fireEvent.click(screen.getByRole('button', { name: /Logout/i }))

    await waitFor(() => {
      expect(mockSignOut).toHaveBeenCalledTimes(1)
    })
    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/login')
    })
    expect(mockRefresh).toHaveBeenCalledTimes(1)
    expect(queryClient.getQueryData(['onboarding', 'currentUser'])).toBeUndefined()
  })

  it('falls back to POST /api/auth/sign-out and still redirects when authClient.signOut returns an error', async () => {
    mockUser.mockReturnValue({
      user: {
        id: 'u-1',
        name: 'Normal Student',
        email: 'student@example.com',
        roles: ['student'],
      },
      isLoading: false,
    })
    mockSignOut.mockResolvedValue({ data: null, error: { message: 'Failed' } })
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(JSON.stringify({ success: true }), { status: 200 }))

    render(<Sidebar />)
    fireEvent.click(screen.getByRole('button', { name: /Logout/i }))

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith('/api/auth/sign-out', {
        method: 'POST',
        credentials: 'include',
      })
    })
    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/login')
    })

    fetchSpy.mockRestore()
  })
})
