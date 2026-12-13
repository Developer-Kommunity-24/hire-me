'use client'

import { useMemo } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { SearchableCombobox } from '@/components/ui/searchable-combobox'
import {
  DEGREE_OPTIONS,
  getSpecializationOptionsForDegree,
  isEngineeringDegree,
  shouldClearSpecializationOnDegreeChange,
} from '@/lib/constants/education'
import type { AcademicData, AcademicsEditSectionProps } from '../types'

export default function AcademicsEditSection({
  academics,
  onChange,
  errors,
}: AcademicsEditSectionProps) {
  const handleFieldChange = (field: keyof AcademicData, value: string) => {
    onChange({ ...academics, [field]: value })
  }

  const showEngineeringSpecializations = isEngineeringDegree(academics.major)
  const specializationOptions = useMemo(
    () => getSpecializationOptionsForDegree(academics.major),
    [academics.major],
  )

  const handleDegreeChange = (nextDegree: string) => {
    const shouldClearMinor = shouldClearSpecializationOnDegreeChange(nextDegree, academics.minor)
    onChange({
      ...academics,
      major: nextDegree,
      minor: shouldClearMinor ? '' : academics.minor,
    })
  }

  return (
    <Card>
      <CardContent>
        <div className="border-b border-border-subtle pb-4 mb-6">
          <h2 className="text-xl font-bold tracking-tight text-text-main">Academics</h2>
          <p className="text-xs text-text-muted mt-1">
            Keep your GPA, degree, specialization, and graduation year up-to-date.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
          <div>
            <label
              htmlFor="edit-gpa"
              className="block text-xs font-bold text-text-muted uppercase tracking-wider mb-1.5"
            >
              GPA
            </label>
            <Input
              id="edit-gpa"
              type="text"
              value={academics.gpa}
              onChange={(e) => handleFieldChange('gpa', e.target.value)}
              placeholder="e.g. 3.9 / 4.0"
              aria-invalid={Boolean(errors?.gpa)}
            />
            {errors?.gpa && (
              <p className="mt-1.5 text-xs text-red-500 font-medium" role="alert">
                {errors.gpa}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="edit-expected-grad"
              className="block text-xs font-bold text-text-muted uppercase tracking-wider mb-1.5"
            >
              Graduation Date / Expected Graduation
            </label>
            <Input
              id="edit-expected-grad"
              type="text"
              value={academics.expectedGraduation}
              onChange={(e) => handleFieldChange('expectedGraduation', e.target.value)}
              placeholder="e.g. May 2025"
              aria-invalid={Boolean(errors?.expectedGraduation)}
            />
            {errors?.expectedGraduation && (
              <p className="mt-1.5 text-xs text-red-500 font-medium" role="alert">
                {errors.expectedGraduation}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="edit-major"
              className="block text-xs font-bold text-text-muted uppercase tracking-wider mb-1.5"
            >
              Degree
            </label>
            <SearchableCombobox
              id="edit-major"
              value={academics.major}
              onChange={handleDegreeChange}
              options={DEGREE_OPTIONS}
              allowCustom
              placeholder="Select or search degree..."
              emptyMessage="No matching degree options"
              aria-invalid={Boolean(errors?.major)}
            />
            {errors?.major && (
              <p className="mt-1.5 text-xs text-red-500 font-medium" role="alert">
                {errors.major}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="edit-minor"
              className="block text-xs font-bold text-text-muted uppercase tracking-wider mb-1.5"
            >
              Specialization
            </label>
            {showEngineeringSpecializations ? (
              <SearchableCombobox
                id="edit-minor"
                value={academics.minor}
                onChange={(value) => handleFieldChange('minor', value)}
                options={specializationOptions}
                allowCustom
                otherOptionLabel="Other (enter custom specialization)"
                otherPlaceholder="Type your specialization / branch..."
                placeholder="Select or search B.E. / B.Tech branch..."
                emptyMessage="No matching specializations"
              />
            ) : (
              <Input
                id="edit-minor"
                type="text"
                value={academics.minor}
                onChange={(e) => handleFieldChange('minor', e.target.value)}
                placeholder="Enter your specialization or branch..."
              />
            )}
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="edit-honors"
              className="block text-xs font-bold text-text-muted uppercase tracking-wider mb-1.5"
            >
              Academic Honors / Awards
            </label>
            <Input
              id="edit-honors"
              type="text"
              value={academics.honors}
              onChange={(e) => handleFieldChange('honors', e.target.value)}
              placeholder="e.g. Dean's List (All Semesters), Summa Cum Laude"
            />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
