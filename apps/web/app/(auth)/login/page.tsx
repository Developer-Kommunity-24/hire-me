'use client'

import { ArrowLeft, Loader2 } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

import Button from '@/components/common/Button'
import ContactHelpLink from '@/components/common/ContactHelpLink'
import { SetupBoard, SetupBoardTile } from '@/components/onboarding/setup-board'
import { SetupShell } from '@/components/onboarding/setup-shell'
import { resolveAuthRedirectTarget, useAuth, useSocialSignIn } from '@/lib/hooks/use-auth'

export default function LoginPage() {
  const reduceMotion = useReducedMotion()
  const router = useRouter()
  const { user, isLoading: isAuthLoading } = useAuth()

  const [isRedirecting, setIsRedirecting] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  const redirectTarget = resolveAuthRedirectTarget(user, isAuthLoading)

  // If user is already authenticated and has an account, navigate directly to dashboard
  useEffect(() => {
    if (redirectTarget) {
      router.replace(redirectTarget)
    }
  }, [redirectTarget, router])

  const socialSignInMutation = useSocialSignIn()

  const handleGoogleLogin = async () => {
    if (isRedirecting) return
    setIsRedirecting(true)
    setErrorMsg('')

    try {
      await socialSignInMutation.mutateAsync({
        provider: 'google',
        callbackURL: '/role-select',
      })
    } catch (err: unknown) {
      setIsRedirecting(false)
      setErrorMsg(
        err instanceof Error ? err.message : 'Could not start Google sign-in. Please try again.',
      )
    }
  }

  return (
    <SetupShell
      rootId="app-root"
      contentClassName="max-w-[380px]"
      topActions={
        <>
          <ContactHelpLink
            label="Need help?"
            labelClassName="hidden sm:inline"
            className="rounded-lg px-2.5 py-1.5 hover:bg-bg-page"
          />
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-text-muted transition-colors hover:bg-bg-page hover:text-text-main"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Back to home</span>
            <span className="sm:hidden">Home</span>
          </Link>
        </>
      }
      board={
        <SetupBoard title="Your vision board">
          <SetupBoardTile label="Account" status="active">
            <p className="text-xs font-medium text-text-main">
              {isRedirecting ? 'Connecting Google…' : 'Sign in with Google'}
            </p>
          </SetupBoardTile>

          <SetupBoardTile label="Role" />

          <SetupBoardTile label="Profile" colSpan={2} />

          <SetupBoardTile label="Verification" />

          <SetupBoardTile label="Workspace" />
        </SetupBoard>
      }
    >
      <section id="login-card" aria-labelledby="login-heading">
        <h1
          id="login-heading"
          className="text-2xl font-bold tracking-tight text-text-main sm:text-[32px] sm:leading-[1.15]"
        >
          Sign in to Hire Me
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-text-muted">
          {redirectTarget
            ? 'Opening your dashboard…'
            : 'Use your Google account to set up your profile or continue to your dashboard.'}
        </p>

        <div className="mt-7 min-h-[88px]">
          <AnimatePresence>
            {errorMsg && (
              <motion.div
                id="login-error"
                role="alert"
                initial={reduceMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={reduceMotion ? undefined : { opacity: 0 }}
                transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
              >
                {errorMsg}
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence mode="wait" initial={false}>
            {redirectTarget ? (
              <motion.div
                key="redirecting"
                initial={reduceMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={reduceMotion ? undefined : { opacity: 0 }}
                transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                className="flex items-center gap-2.5 rounded-xl border border-border-subtle bg-bg-page px-4 py-3 text-sm text-text-muted"
              >
                <Loader2
                  className="size-4 shrink-0 animate-spin text-text-main"
                  aria-hidden="true"
                />
                <span>Redirecting to your dashboard…</span>
              </motion.div>
            ) : (
              <motion.div
                key="form"
                initial={reduceMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={reduceMotion ? undefined : { opacity: 0 }}
                transition={{ duration: 0.15, ease: [0.22, 1, 0.36, 1] }}
              >
                <div className="grid">
                  <Button
                    type="button"
                    id="google-login-btn"
                    size="lg"
                    disabled={isRedirecting}
                    onClick={() => void handleGoogleLogin()}
                  >
                    {isRedirecting ? (
                      <>
                        <Loader2 className="size-4 shrink-0 animate-spin" aria-hidden="true" />
                        <span>Taking you to Google…</span>
                      </>
                    ) : (
                      <>
                        <svg className="size-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                          <path
                            fill="#4285F4"
                            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                          />
                          <path
                            fill="#34A853"
                            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                          />
                          <path
                            fill="#FBBC05"
                            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                          />
                          <path
                            fill="#EA4335"
                            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                          />
                        </svg>
                        <span>Continue with Google</span>
                      </>
                    )}
                  </Button>
                </div>

                <p className="mt-5 text-xs leading-relaxed text-text-muted">
                  By continuing, you acknowledge our{' '}
                  <Link
                    href="/privacy"
                    className="font-medium text-text-main underline underline-offset-4 hover:text-brand-dark"
                  >
                    Privacy Policy
                  </Link>
                  .
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>
    </SetupShell>
  )
}
