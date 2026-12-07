'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { authClient } from '@/lib/auth/client'
import { apiFetch, ApiError, getErrorMessage } from '@/lib/api-client'
import { type SelfAssignableRole } from '@/lib/schemas/auth.schema'
import { ONBOARDING_QUERY_KEYS } from './use-onboarding'

export interface SocialSignInOptions {
  provider: 'google'
  callbackURL: string
}

export interface AuthUser {
  id: string
  name: string
  email: string
  roles: string[]
  role?: string
  hasAccount?: boolean
  dashboardUrl?: string
}

export function useAuth() {
  const session = authClient.useSession()

  const userQuery = useQuery({
    queryKey: ONBOARDING_QUERY_KEYS.currentUser,
    queryFn: async () => {
      try {
        const res = await apiFetch<{
          user: {
            id: string
            email: string
            fullName: string
            roles: string[]
            hasAccount?: boolean
            dashboardUrl?: string
          }
        }>('/api/users/me')
        return res.user
      } catch {
        return null
      }
    },
    enabled: Boolean(session.data?.user),
  })

  const sessionUser = session.data?.user
  const dbUser = sessionUser ? userQuery.data : undefined

  const id = sessionUser?.id || dbUser?.id || ''
  const name = dbUser?.fullName || sessionUser?.name || ''
  const email = dbUser?.email || sessionUser?.email || ''
  const roles = dbUser?.roles || []
  const role = roles[0]
  const hasAccount = dbUser?.hasAccount
  const dashboardUrl = dbUser?.dashboardUrl

  const user: AuthUser | null = id
    ? {
        id,
        name,
        email,
        roles,
        role,
        hasAccount,
        dashboardUrl,
      }
    : null

  return {
    user,
    isLoading: session.isPending || (Boolean(sessionUser) && userQuery.isLoading),
  }
}

/**
 * Resolves where an authenticated user should be redirected from `/login` or `/role-select`.
 * Incomplete recruiters (`hasAccount === false`) must never be sent to `/dashboard/recruiter`.
 */
export function resolveAuthRedirectTarget(
  user: AuthUser | null,
  isAuthLoading: boolean,
  options: { allowIncompleteRoleSelection?: boolean } = {},
): string | null {
  if (isAuthLoading || !user) {
    return null
  }

  if (user.hasAccount && user.dashboardUrl) {
    return user.dashboardUrl
  }

  if (user.roles?.includes('core_admin')) {
    return '/admin'
  }

  if (user.roles?.includes('club_admin')) {
    return '/student-admin/members'
  }

  if (user.roles?.includes('recruiter')) {
    if (user.hasAccount) {
      return '/dashboard/recruiter'
    }
    return options.allowIncompleteRoleSelection ? null : '/recruiter'
  }

  return null
}

export function useSocialSignIn() {
  return useMutation({
    mutationFn: async ({ provider, callbackURL }: SocialSignInOptions) => {
      const { error } = await authClient.signIn.social({
        provider,
        callbackURL,
      })

      if (error) {
        throw new ApiError(400, error.message ?? 'Could not start sign-in. Please try again.')
      }

      return true
    },
    onError: (error: Error) => {
      toast.error(getErrorMessage(error, 'Authentication failed'))
    },
  })
}

export function useSetUserRole() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (role: SelfAssignableRole) => {
      const data = await apiFetch<{ user: unknown }>('/api/users/me/role', {
        method: 'PATCH',
        body: { role },
      })
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ONBOARDING_QUERY_KEYS.currentUser })
    },
    onError: (error: Error) => {
      toast.error(getErrorMessage(error, 'Could not save your role.'))
    },
  })
}
