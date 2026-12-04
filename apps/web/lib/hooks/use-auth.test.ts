import { describe, expect, it } from 'vitest'
import { resolveAuthRedirectTarget, type AuthUser } from './use-auth'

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
