'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery } from '@tanstack/react-query'
import { motion, AnimatePresence, useReducedMotion } from 'motion/react'
import { ArrowLeft, ArrowRight, Users } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'

import ContactHelpLink from '@/components/common/ContactHelpLink'
import { Button } from '@/components/ui/button'
import { SetupShell } from '@/components/onboarding/setup-shell'
import { RecruiterSetupBoard } from '@/components/onboarding/recruiter/recruiter-setup-board'
import { RecruiterOnboardingStepper } from '@/components/onboarding/recruiter/recruiter-onboarding-stepper'
import { StepAboutYou } from '@/components/onboarding/recruiter/step-about-you'
import { StepCompany } from '@/components/onboarding/recruiter/step-company'
import { StepBioReview } from '@/components/onboarding/recruiter/step-bio-review'
import { apiFetch, ApiError } from '@/lib/api-client'
import { useAuth } from '@/lib/hooks/use-auth'
import { ONBOARDING_QUERY_KEYS, useCreateRecruiterProfile } from '@/lib/hooks/use-onboarding'
import { useRecruiterDraft } from '@/lib/hooks/use-recruiter-draft'
import {
  DEFAULT_RECRUITER_WIZARD_VALUES,
  FINAL_STEP,
  FIRST_STEP,
  recruiterWizardSchema,
  SECOND_STEP,
  STEP_1_FIELDS,
  STEP_2_FIELDS,
  type RecruiterStepNumber,
  type RecruiterWizardInput,
} from '@/lib/schemas/recruiter-onboarding.schema'
import { showConfetti, ONBOARDING_REDIRECT_DELAY_MS } from '@/lib/utils/confetti'

const STEP_TRANSITION = { duration: 0.16, ease: [0.22, 1, 0.36, 1] as const }
const STEP_ANIM_INITIAL = { opacity: 0 }
const STEP_ANIM_ANIMATE = { opacity: 1 }
const STEP_ANIM_EXIT = { opacity: 0 }

export default function RecruiterOnboardingPage() {
  const reduceMotion = useReducedMotion()
  const router = useRouter()
  const [step, setStep] = useState<RecruiterStepNumber>(FIRST_STEP)
  const [highestStep, setHighestStep] = useState<RecruiterStepNumber>(FIRST_STEP)
  const [isCompleted, setIsCompleted] = useState(false)

  const { user, isLoading: isAuthLoading } = useAuth()
  const createRecruiterMutation = useCreateRecruiterProfile()
  const { loadDraft, saveDraft, clearDraft } = useRecruiterDraft(user?.id)

  const hasHydratedRef = useRef(false)
  const stepRef = useRef<RecruiterStepNumber>(FIRST_STEP)
  const highestStepRef = useRef<RecruiterStepNumber>(FIRST_STEP)
  stepRef.current = step
  highestStepRef.current = highestStep
  const redirectTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    return () => {
      if (redirectTimeoutRef.current) {
        clearTimeout(redirectTimeoutRef.current)
      }
    }
  }, [])

  // Check whether a recruiter profile already exists on the backend to avoid re-onboarding
  const { data: profileCheck, isLoading: isProfileCheckLoading } = useQuery({
    queryKey: [...ONBOARDING_QUERY_KEYS.recruiterProfileCheck, user?.id],
    queryFn: async () => {
      try {
        return await apiFetch<{ recruiter: unknown }>('/api/recruiters/me')
      } catch (err) {
        if (err instanceof ApiError && err.status === 404) {
          return { recruiter: null }
        }
        throw err
      }
    },
    enabled: Boolean(user?.id),
    retry: false,
    refetchOnReconnect: false,
    staleTime: Infinity,
  })

  // If recruiter already has a profile, redirect directly to recruiter dashboard
  useEffect(() => {
    if (profileCheck?.recruiter) {
      router.replace('/dashboard/recruiter')
    }
  }, [profileCheck, router])

  const {
    register,
    handleSubmit,
    trigger,
    getValues,
    setValue,
    reset,
    watch,
    control,
    getFieldState,
    formState: { errors },
  } = useForm<RecruiterWizardInput>({
    resolver: zodResolver(recruiterWizardSchema),
    mode: 'onTouched',
    defaultValues: DEFAULT_RECRUITER_WIZARD_VALUES,
  })

  const watchedValues = useWatch({ control })

  // Hydrate draft or existing profile once user identity is resolved
  useEffect(() => {
    if (!user?.id) return

    if (!hasHydratedRef.current) {
      hasHydratedRef.current = true
      const draft = loadDraft()
      if (draft?.values) {
        reset({ ...DEFAULT_RECRUITER_WIZARD_VALUES, ...draft.values })
        const restoredStep = draft.step ?? FIRST_STEP
        const restoredHighest = Math.max(
          draft.highestStep ?? FIRST_STEP,
          restoredStep,
        ) as RecruiterStepNumber
        setStep(restoredStep)
        setHighestStep(restoredHighest)
      } else if (profileCheck?.recruiter) {
        const existing = profileCheck.recruiter as Record<string, unknown>
        if (user.name) setValue('fullName', user.name)
        if (typeof existing.companyName === 'string') setValue('companyName', existing.companyName)
        if (typeof existing.companyMail === 'string') setValue('companyMail', existing.companyMail)
        if (typeof existing.companyUrl === 'string') setValue('companyUrl', existing.companyUrl)
        if (typeof existing.headquartersLocation === 'string') {
          setValue('headquartersLocation', existing.headquartersLocation)
        }
      } else if (user.name) {
        setValue('fullName', user.name)
      }
    } else if (user.name) {
      // Late-arriving name only populates if user has not typed and field is not dirty
      const currentFullName = getValues('fullName')
      const isDirty = getFieldState('fullName').isDirty
      if (!currentFullName && !isDirty) {
        setValue('fullName', user.name)
      }
    }
  }, [
    user?.id,
    user?.name,
    profileCheck?.recruiter,
    loadDraft,
    reset,
    setValue,
    getValues,
    getFieldState,
  ])

  // Auto-save form edits so navigating back or refreshing never drops progress
  useEffect(() => {
    const subscription = watch(() => {
      if (!hasHydratedRef.current || isCompleted) return
      saveDraft(stepRef.current, getValues(), false, highestStepRef.current)
    })
    return () => subscription.unsubscribe()
  }, [watch, saveDraft, getValues, isCompleted])

  const onFinalSubmit = async (data: RecruiterWizardInput) => {
    try {
      // Forward company fields to create recruiter profile
      await createRecruiterMutation.mutateAsync({
        companyName: data.companyName,
        companyMail: data.companyMail,
        companyUrl: data.companyUrl,
        headquartersLocation: data.headquartersLocation,
      })
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        // Recruiter profile already exists on backend: update it
        await apiFetch('/api/recruiters/me', {
          method: 'PATCH',
          body: {
            companyName: data.companyName,
            companyMail: data.companyMail,
            companyUrl: data.companyUrl || null,
            headquartersLocation: data.headquartersLocation || null,
          },
        })
      } else {
        return
      }
    }

    clearDraft()
    setIsCompleted(true)
    showConfetti()

    redirectTimeoutRef.current = setTimeout(() => {
      router.push('/dashboard/recruiter')
    }, ONBOARDING_REDIRECT_DELAY_MS)
  }
  const goToStep = (nextStep: RecruiterStepNumber) => {
    const nextHighest = (nextStep > highestStep ? nextStep : highestStep) as RecruiterStepNumber
    setHighestStep(nextHighest)
    setStep(nextStep)
    saveDraft(nextStep, getValues(), false, nextHighest)
  }

  const handleNext = async () => {
    if (step === FIRST_STEP) {
      const isValid = await trigger(STEP_1_FIELDS)
      if (isValid) {
        goToStep(SECOND_STEP)
      }
    } else if (step === SECOND_STEP) {
      const isValid = await trigger(STEP_2_FIELDS)
      if (isValid) {
        goToStep(FINAL_STEP)
      }
    } else if (step === FINAL_STEP) {
      void handleSubmit(onFinalSubmit)()
    }
  }

  const handleBack = () => {
    if (step === FIRST_STEP) {
      saveDraft(step, getValues(), false, highestStep)
      router.push('/role-select')
    } else {
      goToStep((step - 1) as RecruiterStepNumber)
    }
  }

  const handleStepClick = async (targetStep: RecruiterStepNumber) => {
    if (targetStep === step) return

    if (targetStep < step) {
      goToStep(targetStep)
      return
    }

    if (targetStep === SECOND_STEP) {
      const isStep1Valid = await trigger(STEP_1_FIELDS)
      if (!isStep1Valid) {
        if (step !== FIRST_STEP) goToStep(FIRST_STEP)
        return
      }
    } else if (targetStep === FINAL_STEP) {
      const isStep1Valid = await trigger(STEP_1_FIELDS)
      if (!isStep1Valid) {
        if (step !== FIRST_STEP) goToStep(FIRST_STEP)
        return
      }

      const isStep2Valid = await trigger(STEP_2_FIELDS)
      if (!isStep2Valid) {
        if (step !== SECOND_STEP) {
          goToStep(SECOND_STEP)
        }
        return
      }
    }

    goToStep(targetStep)
  }

  const isSaving = createRecruiterMutation.isPending

  const isRedirectingToDashboard = Boolean(profileCheck?.recruiter)

  const isCheckingSession =
    !isCompleted &&
    !isSaving &&
    (isAuthLoading || isProfileCheckLoading || isRedirectingToDashboard)

  return (
    <SetupShell
      contentClassName="max-w-[560px]"
      topActions={
        <>
          <Link
            href="/role-select"
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-text-muted transition-colors hover:bg-bg-page hover:text-text-main"
          >
            <Users className="size-3.5" aria-hidden="true" />
            <span>Switch Role</span>
          </Link>
          <ContactHelpLink
            label="Need help?"
            labelClassName="hidden sm:inline"
            className="rounded-lg px-2.5 py-1.5 hover:bg-bg-page"
            userEmail={user?.email}
          />
        </>
      }
      board={<RecruiterSetupBoard values={watchedValues} currentStep={step} />}
    >
      <div className="flex min-h-[540px] flex-col justify-between pt-4">
        <AnimatePresence mode="wait" initial={false}>
          {isCheckingSession ? (
            <motion.div
              key="loading"
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={reduceMotion ? undefined : { opacity: 0 }}
              transition={{ duration: 0.14 }}
              className="flex min-h-0 flex-1 flex-col space-y-4 py-2"
              aria-busy="true"
            >
              <div className="h-12 w-full animate-pulse rounded-xl bg-bg-page" />
              <div className="h-6 w-48 animate-pulse rounded-lg bg-bg-page" />
              <div className="h-10 w-full animate-pulse rounded-xl bg-bg-page" />
              <div className="h-10 w-full animate-pulse rounded-xl bg-bg-page" />
            </motion.div>
          ) : (
            <motion.div
              key="wizard"
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={reduceMotion ? undefined : { opacity: 0 }}
              transition={STEP_TRANSITION}
              className="flex min-h-0 flex-1 flex-col justify-between pt-1.5 selection:bg-recruiter/20 selection:text-text-main"
            >
              <RecruiterOnboardingStepper
                currentStep={step}
                maxStep={highestStep}
                onStepClick={handleStepClick}
              />

              <div className="flex-1 px-1 py-4">
                <AnimatePresence mode="wait">
                  {step === FIRST_STEP && (
                    <motion.div
                      key="step-1"
                      initial={STEP_ANIM_INITIAL}
                      animate={STEP_ANIM_ANIMATE}
                      exit={STEP_ANIM_EXIT}
                      transition={STEP_TRANSITION}
                    >
                      <StepAboutYou register={register} errors={errors} />
                    </motion.div>
                  )}

                  {step === SECOND_STEP && (
                    <motion.div
                      key="step-2"
                      initial={STEP_ANIM_INITIAL}
                      animate={STEP_ANIM_ANIMATE}
                      exit={STEP_ANIM_EXIT}
                      transition={STEP_TRANSITION}
                    >
                      <StepCompany register={register} errors={errors} />
                    </motion.div>
                  )}

                  {step === FINAL_STEP && (
                    <motion.div
                      key="step-3"
                      initial={STEP_ANIM_INITIAL}
                      animate={STEP_ANIM_ANIMATE}
                      exit={STEP_ANIM_EXIT}
                      transition={STEP_TRANSITION}
                    >
                      <StepBioReview register={register} errors={errors} />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-border-subtle/50 shrink-0">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleBack}
                  disabled={isSaving}
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back</span>
                </Button>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => saveDraft(step, getValues(), true, highestStep)}
                    disabled={isSaving || isCompleted}
                  >
                    <span>Save Draft</span>
                  </Button>

                  <Button
                    type="button"
                    size="sm"
                    onClick={handleNext}
                    disabled={isSaving || isCompleted}
                  >
                    {step < FINAL_STEP ? (
                      <>
                        <span>Next</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    ) : (
                      <>
                        <span>{isCompleted ? 'Profile Created!' : 'Complete Setup'}</span>
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </SetupShell>
  )
}
