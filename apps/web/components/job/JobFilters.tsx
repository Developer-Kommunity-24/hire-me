'use client'

import { useState } from 'react'
import { ChevronDown, SlidersHorizontal } from 'lucide-react'

type RoleType = 'All' | 'Internship' | 'Full-time' | 'Part-time' | 'Contract'
type WorkModel = 'All' | 'Remote' | 'Hybrid' | 'On-site'

type JobFiltersProps = {
  roleType: RoleType
  workModel: WorkModel
  onRoleTypeChange: (value: RoleType) => void
  onWorkModelChange: (value: WorkModel) => void
}

const roleTypes: RoleType[] = ['All', 'Internship', 'Full-time', 'Part-time', 'Contract']

const workModels: WorkModel[] = ['All', 'Remote', 'Hybrid', 'On-site']

export default function JobFilters({
  roleType,
  workModel,
  onRoleTypeChange,
  onWorkModelChange,
}: JobFiltersProps) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const activeCount = (roleType !== 'All' ? 1 : 0) + (workModel !== 'All' ? 1 : 0)

  return (
    <aside className="h-fit rounded-2xl border border-border-subtle bg-card p-4 sm:p-5 lg:sticky lg:top-24">
      <button
        type="button"
        onClick={() => setMobileOpen((prev) => !prev)}
        aria-expanded={mobileOpen}
        className="flex w-full items-center justify-between lg:pointer-events-none cursor-pointer lg:cursor-default"
      >
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-brand" />
          <h2 className="text-sm font-bold text-text-main">Filters</h2>
          {activeCount > 0 && (
            <span className="lg:hidden rounded-full bg-brand-light px-2 py-0.5 text-[11px] font-bold text-brand-dark">
              {activeCount}
            </span>
          )}
        </div>
        <ChevronDown
          className={`h-4 w-4 text-text-muted transition-transform lg:hidden ${
            mobileOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      <div className={`${mobileOpen ? 'block' : 'hidden'} lg:block`}>
        <div className="mt-5 lg:mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-6 lg:gap-0">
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

          <div className="sm:border-t-0 sm:pt-0 lg:mt-7 border-t border-border-subtle pt-6 lg:border-t lg:pt-6">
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
