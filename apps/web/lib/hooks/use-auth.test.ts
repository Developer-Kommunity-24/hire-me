import { createElement, type ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { resolveAuthRedirectTarget, useAuth, type AuthUser } from './use-auth'
import { ONBOARDING_QUERY_KEYS } from './use-onboarding'

const { mockUseSession } = vi.hoisted(() => ({
  mockUseSession: vi.fn<
    () => { data: { user: { id: string; name: string; email: string } } | null; isPending: boolean }
  >(() => ({ data: null, isPending: false })),
}))

vi.mock('@/lib/auth/client', () => ({
  authClient: {
    useSession: () => mockUseSession(),
  },
}))

function makeUser(overrides: Partial<AuthUser> = {}): AuthUser {
  return {
    id: 'user-1',
    name: 'Test User',
    email: 'test@example.com',
    roles: ['recruiter'],
    hasAccount: false,
    dashboardUrl: '/recruiter',
    ...overrides,
  }
}

describe('resolveAuthRedirectTarget', () => {
  it('routes an incomplete recruiter to /recruiter on login, not /dashboard/recruiter', () => {
    const target = resolveAuthRedirectTarget(
      makeUser({ roles: ['recruiter'], hasAccount: false }),
      false,
    )
    expect(target).toBe('/recruiter')
  })

  it('keeps an incomplete recruiter on /role-select when allowIncompleteRoleSelection is true', () => {
    const target = resolveAuthRedirectTarget(
      makeUser({ roles: ['recruiter'], hasAccount: false }),
      false,
      { allowIncompleteRoleSelection: true },
    )
    expect(target).toBeNull()
  })

  it('routes a completed recruiter to /dashboard/recruiter', () => {
    const target = resolveAuthRedirectTarget(
      makeUser({
        roles: ['recruiter'],
        hasAccount: true,
        dashboardUrl: '/dashboard/recruiter',
      }),
      false,
    )
    expect(target).toBe('/dashboard/recruiter')
  })

  it('routes core_admin to /admin and club_admin to /student-admin/members', () => {
    expect(
      resolveAuthRedirectTarget(
        makeUser({ roles: ['core_admin'], hasAccount: true, dashboardUrl: '/admin' }),
        false,
      ),
    ).toBe('/admin')

    expect(
      resolveAuthRedirectTarget(
        makeUser({
          roles: ['club_admin'],
          hasAccount: true,
          dashboardUrl: '/student-admin/members',
        }),
        false,
      ),
    ).toBe('/student-admin/members')
  })
})

describe('useAuth', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns null user when session is cleared even if currentUser query data remains cached', () => {
    const queryClient = new QueryClient()
    queryClient.setQueryData(ONBOARDING_QUERY_KEYS.currentUser, {
      id: 'user-1',
      email: 'test@example.com',
      fullName: 'Test User',
      roles: ['student'],
      hasAccount: true,
      dashboardUrl: '/student/jobs',
    })
    mockUseSession.mockReturnValue({ data: null, isPending: false })

    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(QueryClientProvider, { client: queryClient }, children)

    const { result } = renderHook(() => useAuth(), { wrapper })

    expect(result.current.user).toBeNull()
    expect(result.current.isLoading).toBe(false)
  })
})
