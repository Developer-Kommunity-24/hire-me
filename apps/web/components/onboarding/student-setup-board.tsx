'use client'

import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { SetupBoard, SetupBoardTile } from '@/components/onboarding/setup-board'
import type { StepNumber } from '@/components/onboarding/student-onboarding-stepper'
import type { StudentOnboardingInput } from '@/lib/schemas/student-onboarding.schema'

interface StudentSetupBoardProps {
  values: Partial<StudentOnboardingInput>
  currentStep: StepNumber
}

const MAX_VISIBLE_SKILLS = 6

export function StudentSetupBoard({ values, currentStep }: StudentSetupBoardProps) {
  const reduceMotion = useReducedMotion()
  const fullName = values.fullName?.trim() ?? ''
  const headline = values.headline?.trim() ?? ''
  const bio = values.bio?.trim() ?? ''
  const school = values.school?.trim() ?? ''
  const degree = values.degree?.trim() ?? ''
  const specialization = values.specialization?.trim() ?? ''
  const graduationYear = values.graduationYear?.trim() ?? ''
  const gpa = values.gpa?.trim() ?? ''
  const skills = values.skills ?? []
  const experienceRole = values.experienceRole?.trim() ?? ''
  const experienceCompany = values.experienceCompany?.trim() ?? ''

  const activeLinks = [
    values.githubUrl?.trim() ? 'GitHub' : null,
    values.linkedinUrl?.trim() ? 'LinkedIn' : null,
    values.portfolioUrl?.trim() ? 'Portfolio' : null,
    values.resumeUrl?.trim() ? 'Resume' : null,
  ].filter((item): item is string => item !== null)

  const firstName = fullName.split(/\s+/)[0]
  const boardTitle = firstName ? `${firstName}'s vision board` : 'Your vision board'

  const hasAbout = Boolean(fullName || headline || bio)
  const hasEducation = Boolean(school || degree)
  const hasSkills = skills.length > 0
  const hasExperience = Boolean(experienceRole || experienceCompany)
  const hasLinks = activeLinks.length > 0

  const visibleSkills = skills.slice(0, MAX_VISIBLE_SKILLS)
  const extraSkillsCount = Math.max(0, skills.length - MAX_VISIBLE_SKILLS)

  return (
    <SetupBoard title={boardTitle}>
      <SetupBoardTile
        label="About You"
        colSpan={2}
        status={currentStep === 1 ? 'active' : hasAbout ? 'filled' : 'empty'}
      >
        {hasAbout && (
          <div className="space-y-1">
            {fullName && <p className="text-xs font-semibold text-text-main">{fullName}</p>}
            {headline && <p className="text-xs text-text-muted">{headline}</p>}
            {bio && <p className="line-clamp-2 text-xs leading-relaxed text-text-muted">{bio}</p>}
          </div>
        )}
      </SetupBoardTile>

      <SetupBoardTile
        label="Education"
        colSpan={2}
        status={currentStep === 2 ? 'active' : hasEducation ? 'filled' : 'empty'}
      >
        {hasEducation && (
          <div className="space-y-0.5">
            {(degree || specialization) && (
              <p className="text-xs font-medium text-text-main">
                {[degree, specialization].filter(Boolean).join(' · ')}
              </p>
            )}
            {school && <p className="text-xs text-text-muted">{school}</p>}
            {(graduationYear || gpa) && (
              <p className="pt-0.5 text-[11px] text-text-muted">
                {[graduationYear ? `Class of ${graduationYear}` : '', gpa ? `GPA ${gpa}` : '']
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            )}
          </div>
        )}
      </SetupBoardTile>

      <SetupBoardTile
        label="Skills"
        colSpan={2}
        status={currentStep === 3 ? 'active' : hasSkills ? 'filled' : 'empty'}
      >
        {hasSkills && (
          <div className="flex flex-wrap gap-1.5">
            <AnimatePresence initial={false}>
              {visibleSkills.map((skill) => (
                <motion.span
                  key={skill}
                  initial={reduceMotion ? false : { opacity: 0, scale: 0.92 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={reduceMotion ? undefined : { opacity: 0, scale: 0.92 }}
                  transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                  className="rounded-md border border-border-subtle bg-bg-page px-2 py-0.5 text-[11px] font-medium text-text-main"
                >
                  {skill}
                </motion.span>
              ))}
            </AnimatePresence>
            {extraSkillsCount > 0 && (
              <span className="px-1 py-0.5 text-[11px] text-text-muted">+{extraSkillsCount}</span>
            )}
          </div>
        )}
      </SetupBoardTile>

      <SetupBoardTile
        label="Experience"
        status={hasExperience ? 'filled' : currentStep === 3 ? 'active' : 'empty'}
      >
        {hasExperience && (
          <div>
            {experienceRole && (
              <p className="truncate text-xs font-medium text-text-main">{experienceRole}</p>
            )}
            {experienceCompany && (
              <p className="truncate text-xs text-text-muted">{experienceCompany}</p>
            )}
          </div>
        )}
      </SetupBoardTile>

      <SetupBoardTile
        label="Links"
        status={currentStep === 4 ? 'active' : hasLinks ? 'filled' : 'empty'}
      >
        {hasLinks && <p className="text-xs text-text-main">{activeLinks.join(' · ')}</p>}
      </SetupBoardTile>
    </SetupBoard>
  )
}
