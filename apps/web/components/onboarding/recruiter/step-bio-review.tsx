'use client'

import type { FieldErrors, UseFormRegister } from 'react-hook-form'
import { FormField } from '@/components/ui/form-field'
import type { RecruiterWizardInput } from '@/lib/schemas/recruiter-onboarding.schema'

export const BIO_TEXTAREA_ROWS = 4

export interface StepBioReviewProps {
  register: UseFormRegister<RecruiterWizardInput>
  errors: FieldErrors<RecruiterWizardInput>
}

export function StepBioReview({ register, errors }: StepBioReviewProps) {
  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h2 className="text-xl sm:text-2xl font-extrabold text-text-main tracking-tight">
          Short Bio
        </h2>
        <p className="text-xs sm:text-sm text-text-muted font-medium">
          Add an optional bio before completing setup.
        </p>
      </div>

      <div className="pt-1">
        <FormField label="Short Bio" htmlFor="bio" error={errors.bio?.message}>
          <textarea
            id="bio"
            rows={BIO_TEXTAREA_ROWS}
            placeholder="Tell candidates about your mission, culture, and what your team is building..."
            className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-xs sm:text-sm shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 resize-none placeholder:text-muted-foreground"
            {...register('bio')}
          />
        </FormField>
      </div>
    </div>
  )
}
