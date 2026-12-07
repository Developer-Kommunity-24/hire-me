'use client'

import { ArrowLeft, Loader2 } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { FcGoogle } from 'react-icons/fc'

import Button from '@/components/common/Button'
import ContactHelpLink from '@/components/common/ContactHelpLink'
import { SetupBoard, SetupBoardTile } from '@/components/onboarding/setup-board'
import { SetupShell } from '@/components/onboarding/setup-shell'
import { getErrorMessage } from '@/lib/api-client'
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
      setErrorMsg(getErrorMessage(err, 'Could not start Google sign-in. Please try again.'))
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
                        <FcGoogle className="size-4 shrink-0" aria-hidden="true" />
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
