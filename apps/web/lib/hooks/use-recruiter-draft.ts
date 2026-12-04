'use client'

import type {
  RecruiterStepNumber,
  RecruiterWizardInput,
} from '@/lib/schemas/recruiter-onboarding.schema'
import {
  getOnboardingDraftKey,
  useOnboardingDraft,
  type OnboardingDraftState,
} from './use-onboarding-draft'

export const DRAFT_STORAGE_PREFIX = 'hireme:recruiter_draft:'

export function getRecruiterDraftKey(userId: string): string {
  return getOnboardingDraftKey(DRAFT_STORAGE_PREFIX, userId)
}

export type RecruiterDraftState = OnboardingDraftState<RecruiterStepNumber, RecruiterWizardInput>

export function useRecruiterDraft(userId?: string) {
  return useOnboardingDraft<RecruiterStepNumber, RecruiterWizardInput>(DRAFT_STORAGE_PREFIX, userId)
}
