'use client'

import { SetupBoard, SetupBoardTile } from '@/components/onboarding/setup-board'
import type {
  RecruiterStepNumber,
  RecruiterWizardInput,
} from '@/lib/schemas/recruiter-onboarding.schema'

interface RecruiterSetupBoardProps {
  values: Partial<RecruiterWizardInput>
  currentStep: RecruiterStepNumber
}

export function RecruiterSetupBoard({ values, currentStep }: RecruiterSetupBoardProps) {
  const fullName = values.fullName?.trim() ?? ''
  const jobTitle = values.jobTitle?.trim() ?? ''
  const companyName = values.companyName?.trim() ?? ''
  const companyMail = values.companyMail?.trim() ?? ''
  const companyUrl = values.companyUrl?.trim() ?? ''
  const headquartersLocation = values.headquartersLocation?.trim() ?? ''
  const bio = values.bio?.trim() ?? ''

  const firstName = fullName.split(/\s+/)[0]
  const ownerLabel = companyName || firstName
  const boardTitle = ownerLabel ? `${ownerLabel}'s vision board` : 'Your vision board'

  const hasAbout = Boolean(fullName || jobTitle)
  const hasCompany = Boolean(companyName || companyUrl)
  const hasEmail = Boolean(companyMail)
  const hasLocation = Boolean(headquartersLocation)
  const hasBio = Boolean(bio)

  return (
    <SetupBoard title={boardTitle}>
      <SetupBoardTile
        label="About You"
        colSpan={2}
        status={currentStep === 1 ? 'active' : hasAbout ? 'filled' : 'empty'}
      >
        {hasAbout && (
          <div className="space-y-0.5">
            {fullName && <p className="text-xs font-semibold text-text-main">{fullName}</p>}
            {jobTitle && <p className="text-xs text-text-muted">{jobTitle}</p>}
          </div>
        )}
      </SetupBoardTile>

      <SetupBoardTile
        label="Company"
        status={currentStep === 2 ? 'active' : hasCompany ? 'filled' : 'empty'}
      >
        {hasCompany && (
          <div className="space-y-0.5">
            {companyName && (
              <p className="truncate text-xs font-medium text-text-main">{companyName}</p>
            )}
            {companyUrl && <p className="truncate text-[11px] text-text-muted">{companyUrl}</p>}
          </div>
        )}
      </SetupBoardTile>

      <SetupBoardTile
        label="Work Email"
        status={currentStep === 2 ? 'active' : hasEmail ? 'filled' : 'empty'}
      >
        {hasEmail && <p className="truncate text-xs text-text-main">{companyMail}</p>}
      </SetupBoardTile>

      <SetupBoardTile
        label="Based In"
        colSpan={2}
        status={hasLocation ? 'filled' : currentStep === 2 ? 'active' : 'empty'}
      >
        {hasLocation && <p className="text-xs text-text-main">{headquartersLocation}</p>}
      </SetupBoardTile>

      <SetupBoardTile
        label="Team Bio"
        colSpan={2}
        status={currentStep === 3 ? 'active' : hasBio ? 'filled' : 'empty'}
      >
        {hasBio && <p className="line-clamp-3 text-xs leading-relaxed text-text-muted">{bio}</p>}
      </SetupBoardTile>
    </SetupBoard>
  )
}
