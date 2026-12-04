'use client'

import { Loader2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

import { resolveAuthRedirectTarget, useAuth, useSocialSignIn } from '@/lib/hooks/use-auth'
import { CharactersScene, type CharacterSceneState } from './CharactersScene'

export default function LoginPage() {
  const router = useRouter()
  const { user, isLoading: isAuthLoading } = useAuth()

  const [state, setState] = useState<CharacterSceneState>({
    focusedField: 'none',
    emailLength: 0,
    isSubmitting: false,
    isSuccess: false,
    isError: false,
    isHoveringSubmit: false,
    isHoveringGoogle: false,
    cursorPos: { x: 0, y: 0 },
  })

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

  const failWith = (message: string) => {
    setIsRedirecting(false)
    setErrorMsg(message)
    setState((s) => ({ ...s, isError: true }))
  }

  const handleGoogleLogin = async () => {
    setIsRedirecting(true)
    setErrorMsg('')
    setState((s) => ({ ...s, isError: false }))

    try {
      await socialSignInMutation.mutateAsync({
        provider: 'google',
        callbackURL: '/role-select',
      })
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Could not start Google sign-in. Please try again.'
      failWith(message)
    }
  }

  if (redirectTarget) {
    return (
      <main className="min-h-screen w-full bg-bg-page text-text-main flex items-center justify-center font-sans">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-brand border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-sm text-text-muted">Redirecting to your dashboard...</p>
        </div>
      </main>
    )
  }

  return (
    <main
      id="app-root"
      className="min-h-screen w-full flex items-center justify-center p-3 sm:p-6 md:p-8 bg-page-subtle select-none font-['Plus_Jakarta_Sans',sans-serif]"
    >
      {/* Centered Interactive Login Card */}
      <div
        id="login-card"
        className="w-full max-w-4xl bg-white rounded-2xl sm:rounded-3xl shadow-[0_20px_50px_-10px_rgba(15,23,42,0.12)] border border-slate-200/80 overflow-hidden flex flex-col md:flex-row transition-all"
      >
        {/* Left Pane: Characters Scene */}
        <section
          id="characters-pane"
          className="w-full md:w-[48%] lg:w-1/2 h-[230px] sm:h-[320px] md:h-auto md:min-h-[560px] bg-stage flex shrink-0"
        >
          <CharactersScene state={state} />
        </section>

        {/* Right Pane: Login Form */}
        <section
          id="login-pane"
          className="w-full md:w-[52%] lg:w-1/2 flex flex-col justify-center bg-white"
        >
          <div
            id="login-form-container"
            className="relative flex-1 w-full h-full p-6 sm:p-8 md:p-10 flex flex-col justify-center items-center bg-white"
          >
            {isRedirecting ? (
              <div
                id="redirecting-panel"
                className="flex flex-col items-center justify-center text-center py-8 space-y-5 animate-in fade-in zoom-in-95 duration-300"
              >
                <div className="w-16 h-16 rounded-full bg-zinc-100 text-zinc-600 flex items-center justify-center shadow-xs">
                  <Loader2 className="w-8 h-8 animate-spin" />
                </div>
                <p className="text-sm text-zinc-500 max-w-[280px]">
                  Taking you to Google to finish signing in&hellip;
                </p>
              </div>
            ) : (
              <div className="w-full max-w-[360px] mx-auto space-y-6">
                {/* Header Branding */}
                <div className="flex flex-col items-center text-center">
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 tracking-tight">
                    Welcome
                  </h1>
                  <p className="text-sm text-zinc-500 mt-1">Sign in to continue.</p>
                </div>

                {/* Error banner */}
                {errorMsg && (
                  <div
                    id="login-error"
                    role="alert"
                    className="text-xs text-rose-600 bg-rose-50 border border-rose-100 px-3 py-2 rounded-lg"
                  >
                    {errorMsg}
                  </div>
                )}

                {/* Google Sign-in Button */}
                <div>
                  <button
                    type="button"
                    id="google-login-btn"
                    onClick={() => void handleGoogleLogin()}
                    onMouseEnter={() => setState((s) => ({ ...s, isHoveringGoogle: true }))}
                    onMouseLeave={() => setState((s) => ({ ...s, isHoveringGoogle: false }))}
                    className="w-full flex items-center justify-center gap-2.5 px-5 py-2.5 rounded-xl bg-action-dark hover:bg-black active:scale-95 text-white font-semibold text-sm transition-all shadow-xs cursor-pointer"
                  >
                    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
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
                  </button>
                  <p className="mt-4 text-center text-xs leading-relaxed text-zinc-500">
                    By continuing, you acknowledge our{' '}
                    <Link
                      href="/privacy"
                      className="font-medium text-zinc-700 underline underline-offset-2 hover:text-zinc-900"
                    >
                      Privacy Policy
                    </Link>
                    .
                  </p>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  )
}
