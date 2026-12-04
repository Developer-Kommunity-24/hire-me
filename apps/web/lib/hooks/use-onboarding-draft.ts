'use client'

import { useCallback } from 'react'
import { toast } from 'sonner'

export interface OnboardingDraftState<TStep extends number, TValues> {
  step: TStep
  highestStep?: TStep
  values: TValues
  updatedAt: string
}

export function getOnboardingDraftKey(prefix: string, userId: string): string {
  return `${prefix}${userId}`
}

/**
 * Persists multi-step onboarding progress in `localStorage` scoped per user ID.
 */
export function useOnboardingDraft<TStep extends number, TValues>(prefix: string, userId?: string) {
  const loadDraft = useCallback((): OnboardingDraftState<TStep, TValues> | null => {
    if (typeof window === 'undefined' || !userId) return null

    try {
      const raw = window.localStorage.getItem(getOnboardingDraftKey(prefix, userId))
      if (!raw) return null
      return JSON.parse(raw) as OnboardingDraftState<TStep, TValues>
    } catch {
      return null
    }
  }, [prefix, userId])

  const saveDraft = useCallback(
    (step: TStep, values: TValues, showToast = false, highestStep?: TStep) => {
      if (typeof window === 'undefined' || !userId) return

      try {
        const payload: OnboardingDraftState<TStep, TValues> = {
          step,
          highestStep: highestStep ?? step,
          values,
          updatedAt: new Date().toISOString(),
        }
        window.localStorage.setItem(getOnboardingDraftKey(prefix, userId), JSON.stringify(payload))
        if (showToast) {
          toast.success('Draft saved on this device.')
        }
      } catch {
        if (showToast) {
          toast.error('Could not save draft to local storage.')
        }
      }
    },
    [prefix, userId],
  )

  const clearDraft = useCallback(() => {
    if (typeof window === 'undefined' || !userId) return

    try {
      window.localStorage.removeItem(getOnboardingDraftKey(prefix, userId))
    } catch {
      // Ignore storage clear errors
    }
  }, [prefix, userId])

  return {
    loadDraft,
    saveDraft,
    clearDraft,
  }
}
