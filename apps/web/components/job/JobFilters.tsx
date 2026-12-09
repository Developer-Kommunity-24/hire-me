'use client'

import { useState, type KeyboardEvent } from 'react'
import { Plus, SlidersHorizontal, X } from 'lucide-react'

type RoleType = 'All' | 'Internship' | 'Full-time' | 'Part-time' | 'Contract'
type WorkModel = 'All' | 'Remote' | 'Hybrid' | 'On-site'

type JobFiltersProps = {
  roleType: RoleType
  workModel: WorkModel
  onRoleTypeChange: (value: RoleType) => void
  onWorkModelChange: (value: WorkModel) => void
  selectedSkills?: string[]
  onSkillsChange?: (skills: string[]) => void
  availableSkills?: string[]
}

const roleTypes: RoleType[] = ['All', 'Internship', 'Full-time', 'Part-time', 'Contract']

const workModels: WorkModel[] = ['All', 'Remote', 'Hybrid', 'On-site']

function addUniqueSkills(existing: string[], rawInput: string): string[] {
  const candidates = rawInput
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)

  if (candidates.length === 0) return existing

  const next = [...existing]
  for (const candidate of candidates) {
    if (!next.some((s) => s.toLowerCase() === candidate.toLowerCase())) {
      next.push(candidate)
    }
  }
  return next
}

export default function JobFilters({
  roleType,
  workModel,
  onRoleTypeChange,
  onWorkModelChange,
  selectedSkills = [],
  onSkillsChange,
  availableSkills = [],
}: JobFiltersProps) {
  const [skillInput, setSkillInput] = useState('')

  const handleAddSkills = (raw = skillInput) => {
    if (!onSkillsChange) return
    const next = addUniqueSkills(selectedSkills, raw)
    if (next.length !== selectedSkills.length) {
      onSkillsChange(next)
    }
    setSkillInput('')
  }

  const handleRemoveSkill = (skillToRemove: string) => {
    if (!onSkillsChange) return
    onSkillsChange(
      selectedSkills.filter((skill) => skill.toLowerCase() !== skillToRemove.toLowerCase()),
    )
  }

  const handleSkillKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      handleAddSkills()
    }
  }

  const normalizedQuery = skillInput.trim().toLowerCase()
  const suggestedSkills = availableSkills
    .filter(
      (skill) =>
        !selectedSkills.some((selected) => selected.toLowerCase() === skill.toLowerCase()) &&
        (!normalizedQuery || skill.toLowerCase().includes(normalizedQuery)),
    )
    .slice(0, 12)

  return (
    <aside className="h-fit rounded-2xl border border-border-subtle bg-card p-4 sm:p-5 lg:sticky lg:top-24">
      <div className="flex items-center gap-2">
        <SlidersHorizontal className="h-4 w-4 text-brand" />

        <h2 className="text-sm font-bold text-text-main">Filters</h2>
      </div>

      <div className="mt-4 space-y-5 lg:mt-6 lg:space-y-6">
        {onSkillsChange && (
          <div>
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="skill-filter-input"
                className="text-xs font-bold uppercase tracking-wider text-text-muted"
              >
                Skills
              </label>
              {selectedSkills.length > 0 && (
                <button
                  type="button"
                  onClick={() => onSkillsChange([])}
                  className="text-[11px] font-semibold text-brand hover:text-brand-dark cursor-pointer"
                >
                  Clear ({selectedSkills.length})
                </button>
              )}
            </div>

            <div className="mt-3 flex items-center gap-1.5">
              <input
                id="skill-filter-input"
                type="text"
                value={skillInput}
                onChange={(event) => setSkillInput(event.target.value)}
                onKeyDown={handleSkillKeyDown}
                placeholder="e.g. React, Python"
                className="h-9 min-w-0 flex-1 rounded-lg border border-border-subtle bg-page px-2.5 text-xs text-text-main outline-none transition focus:border-brand focus:bg-card focus:ring-2 focus:ring-brand/10"
              />
              <button
                type="button"
                onClick={() => handleAddSkills()}
                disabled={!skillInput.trim()}
                aria-label="Add skill filter"
                className="inline-flex h-9 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-page px-2.5 text-xs font-semibold text-text-main transition hover:border-brand hover:text-brand disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            {selectedSkills.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {selectedSkills.map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center gap-1 rounded-md border border-brand/25 bg-brand-light px-2 py-0.5 text-xs font-semibold text-brand-dark"
                  >
                    <span>{skill}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveSkill(skill)}
                      aria-label={`Remove ${skill} skill`}
                      className="rounded p-0.5 hover:bg-brand/10 cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            {suggestedSkills.length > 0 && (
              <div className="mt-3">
                <p className="text-[11px] font-medium text-text-muted mb-1.5">
                  {normalizedQuery ? 'Matching skills' : 'Popular in active jobs'}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {suggestedSkills.map((skill) => (
                    <button
                      key={skill}
                      type="button"
                      onClick={() => handleAddSkills(skill)}
                      className="inline-flex items-center gap-1 rounded-md border border-border-subtle bg-page-subtle px-2 py-0.5 text-[11px] font-medium text-text-muted transition hover:border-brand/40 hover:bg-brand-light hover:text-brand-dark cursor-pointer"
                    >
                      <Plus className="h-2.5 w-2.5" />
                      <span>{skill}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        <div
          className={`grid grid-cols-1 gap-5 sm:grid-cols-2 lg:block lg:gap-0 ${
            onSkillsChange ? 'border-t border-border-subtle pt-5 lg:pt-6' : ''
          }`}
        >
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-text-muted">
              Role Type
            </h3>

            <div className="mt-3 space-y-2.5">
              {roleTypes.map((role) => (
                <label
                  key={role}
                  className="flex cursor-pointer items-center gap-3 text-sm text-text-main"
                >
                  <input
                    type="radio"
                    name="role-type"
                    value={role}
                    checked={roleType === role}
                    onChange={() => onRoleTypeChange(role)}
                    className="h-4 w-4 accent-brand"
                  />

                  <span>{role}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="border-t border-border-subtle pt-5 sm:border-t-0 sm:pt-0 lg:mt-7 lg:border-t lg:pt-6">
            <h3 className="text-xs font-bold uppercase tracking-wider text-text-muted">
              Location Model
            </h3>

            <div className="mt-3 space-y-2.5">
              {workModels.map((model) => (
                <label
                  key={model}
                  className="flex cursor-pointer items-center gap-3 text-sm text-text-main"
                >
                  <input
                    type="radio"
                    name="work-model"
                    value={model}
                    checked={workModel === model}
                    onChange={() => onWorkModelChange(model)}
                    className="h-4 w-4 accent-brand"
                  />

                  <span>{model}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
      </div>
    </aside>
  )
}

export type { RoleType, WorkModel }
