'use client'

import { ArrowRight, Check } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { ContactHelpLink } from '@/components/common/ContactHelpLink'
import { SetupBoard, SetupBoardTile } from '@/components/onboarding/setup-board'
import { SetupShell } from '@/components/onboarding/setup-shell'
import { ApiError } from '@/lib/api-client'
import { resolveAuthRedirectTarget, useAuth, useSetUserRole } from '@/lib/hooks/use-auth'
import { type SelfAssignableRole } from '@/lib/schemas/auth.schema'
import { cn } from '@/lib/utils'

export default function RoleSelectPage() {
  const reduceMotion = useReducedMotion()
  const router = useRouter()
  const { user, isLoading: isAuthLoading } = useAuth()
  const [selectedRole, setSelectedRole] = useState<SelfAssignableRole | null>(null)
  const [hoveredRole, setHoveredRole] = useState<SelfAssignableRole | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  const redirectTarget = resolveAuthRedirectTarget(user, isAuthLoading, {
    allowIncompleteRoleSelection: true,
  })

  // If user already has an account, redirect directly to dashboard
  useEffect(() => {
    if (redirectTarget) {
      router.replace(redirectTarget)
    }
  }, [redirectTarget, router])

  const setRoleMutation = useSetUserRole()

  /**
   * Persists the chosen role, then moves on to the matching onboarding flow.
   *
   * The role is authorization state, so it lives in Postgres rather than
   * `localStorage` — navigation only happens once the API confirms the write.
   */
  const handleSelect = async (role: SelfAssignableRole) => {
    if (isSaving) return

    setSelectedRole(role)
    setIsSaving(true)
    setErrorMsg('')

    try {
      await setRoleMutation.mutateAsync(role)
    } catch (error) {
      // An expired session cannot be recovered here — send them back to sign in.
      if (error instanceof ApiError && error.status === 401) {
        router.push('/login')
        return
      }

      setSelectedRole(null)
      setIsSaving(false)
      setErrorMsg(
        error instanceof ApiError
          ? error.message
          : 'Could not save your role. Check your connection and try again.',
      )
      return
    }

    router.push(role === 'student' ? '/student' : '/recruiter')
  }

  const isCheckingSession = isAuthLoading || Boolean(redirectTarget)
  const previewRole = selectedRole ?? hoveredRole
  const firstName = user?.name?.trim().split(/\s+/)[0]
  const boardTitle = firstName ? `${firstName}'s vision board` : 'Your vision board'

  return (
    <SetupShell
      contentClassName="max-w-[460px]"
      topActions={
        <ContactHelpLink
          label="Need help?"
          labelClassName="hidden sm:inline"
          className="rounded-lg px-2.5 py-1.5 hover:bg-bg-page"
          userEmail={user?.email}
        />
      }
      board={
        <SetupBoard title={boardTitle}>
          <SetupBoardTile label="Account" status={user ? 'filled' : 'active'}>
            {user ? (
              <>
                <p className="truncate text-xs font-medium text-text-main">
                  {user.name || 'Signed in'}
                </p>
                {user.email && (
                  <p className="mt-0.5 truncate text-[11px] text-text-muted">{user.email}</p>
                )}
              </>
            ) : undefined}
          </SetupBoardTile>

          <SetupBoardTile label="Target role" status={previewRole ? 'filled' : 'active'}>
            {previewRole ? (
              <p
                className={cn(
                  'text-xs font-semibold',
                  previewRole === 'student' ? 'text-brand-dark' : 'text-recruiter-dark',
                )}
              >
                {previewRole === 'student' ? 'Student' : 'Recruiter'}
              </p>
            ) : undefined}
          </SetupBoardTile>

          <SetupBoardTile
            label={previewRole === 'recruiter' ? 'Company' : 'Education'}
            colSpan={2}
          />

          <SetupBoardTile label={previewRole === 'recruiter' ? 'Work email' : 'Skills'} />

          <SetupBoardTile label="Verification" />
        </SetupBoard>
      }
    >
      <section>
        <h1 className="text-2xl font-bold tracking-tight text-text-main sm:text-[32px] sm:leading-[1.15]">
          How will you use Hire Me?
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-text-muted">
          {redirectTarget ? 'Opening your dashboard…' : 'Choose your role to continue setup.'}
        </p>

        <div className="mt-7 min-h-[176px]">
          <AnimatePresence mode="wait" initial={false}>
            {isCheckingSession ? (
              <motion.div
                key="loading"
                initial={reduceMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={reduceMotion ? undefined : { opacity: 0 }}
                transition={{ duration: 0.14 }}
                className="space-y-3"
                aria-busy="true"
              >
                <div className="h-[80px] w-full animate-pulse rounded-xl border border-border-subtle bg-bg-page/70" />
                <div className="h-[80px] w-full animate-pulse rounded-xl border border-border-subtle bg-bg-page/70" />
              </motion.div>
            ) : (
              <motion.div
                key="roles"
                initial={reduceMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={reduceMotion ? undefined : { opacity: 0 }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                className="space-y-3"
              >
                <button
                  type="button"
                  id="role-student-btn"
                  onClick={() => void handleSelect('student')}
                  disabled={isSaving}
                  onMouseEnter={() => setHoveredRole('student')}
                  onMouseLeave={() => setHoveredRole(null)}
                  onFocus={() => setHoveredRole('student')}
                  onBlur={() => setHoveredRole(null)}
                  className={cn(
                    'group flex w-full cursor-pointer items-center justify-between gap-4 rounded-xl border bg-white px-5 py-4 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-70',
                    selectedRole === 'student'
                      ? 'border-text-main bg-bg-page/60'
                      : 'border-border-subtle hover:border-slate-400',
                  )}
                >
                  <div className="min-w-0">
                    <h2 className="text-sm font-semibold text-text-main sm:text-base">
                      I&apos;m a Student
                    </h2>
                    <p className="mt-0.5 text-xs text-text-muted sm:text-sm">
                      Build your profile, verify DK24 status, and apply for roles.
                    </p>
                  </div>
                  <span className="shrink-0 text-text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-text-main">
                    {selectedRole === 'student' ? (
                      <Check className="size-4 text-brand-dark" aria-hidden="true" />
                    ) : (
                      <ArrowRight className="size-4" aria-hidden="true" />
                    )}
                  </span>
                </button>

                <button
                  type="button"
                  id="role-recruiter-btn"
                  onClick={() => void handleSelect('recruiter')}
                  disabled={isSaving}
                  onMouseEnter={() => setHoveredRole('recruiter')}
                  onMouseLeave={() => setHoveredRole(null)}
                  onFocus={() => setHoveredRole('recruiter')}
                  onBlur={() => setHoveredRole(null)}
                  className={cn(
                    'group flex w-full cursor-pointer items-center justify-between gap-4 rounded-xl border bg-white px-5 py-4 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-70',
                    selectedRole === 'recruiter'
                      ? 'border-text-main bg-bg-page/60'
                      : 'border-border-subtle hover:border-slate-400',
                  )}
                >
                  <div className="min-w-0">
                    <h2 className="text-sm font-semibold text-text-main sm:text-base">
                      I&apos;m a Recruiter
                    </h2>
                    <p className="mt-0.5 text-xs text-text-muted sm:text-sm">
                      Post jobs, discover verified talent, and manage applicants.
                    </p>
                  </div>
                  <span className="shrink-0 text-text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-text-main">
                    {selectedRole === 'recruiter' ? (
                      <Check className="size-4 text-recruiter-dark" aria-hidden="true" />
                    ) : (
                      <ArrowRight className="size-4" aria-hidden="true" />
                    )}
                  </span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {errorMsg && (
          <div
            id="role-select-error"
            role="alert"
            className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
          >
            {errorMsg}
          </div>
        )}
      </section>
    </SetupShell>
  )
}
