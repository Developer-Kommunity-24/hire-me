'use client'

import Link from 'next/link'
import { BriefcaseBusiness, MapPin } from 'lucide-react'

export type Job = {
  id: string
  title: string
  company: string
  location: string
  roleType: 'Internship' | 'Full-time' | 'Part-time' | 'Contract'
  workModel: 'Remote' | 'Hybrid' | 'On-site'
  compensation: string
  techStack: string[]
}

type JobCardProps = {
  job: Job
  selectedSkills?: string[]
  onSkillClick?: (skill: string) => void
}

export default function JobCard({ job, selectedSkills = [], onSkillClick }: JobCardProps) {
  const uniqueStack = [...new Set(job.techStack)]

  return (
    <article className="group rounded-2xl border border-border-subtle bg-card p-4 sm:p-5 transition-all hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-lg">
      <div className="flex items-start justify-between gap-4">
        <Link href={`/jobs/${job.id}`} className="flex min-w-0 flex-1 items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-light font-bold text-brand-dark">
            {job.company.trim().charAt(0).toUpperCase() || '?'}
          </div>

          <div className="min-w-0">
            <h3 className="truncate text-base font-bold text-text-main group-hover:text-brand transition-colors">
              {job.title}
            </h3>

            <p className="mt-1 text-sm font-medium text-text-muted">{job.company}</p>
          </div>
        </Link>
      </div>

      <Link href={`/jobs/${job.id}`} className="block">
        <div className="mt-5 flex flex-wrap gap-x-4 gap-y-2 text-xs text-text-muted">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5" />
            {job.location}
          </span>

          <span className="inline-flex items-center gap-1.5">
            <BriefcaseBusiness className="h-3.5 w-3.5" />
            {job.workModel}
          </span>

          <span>{job.roleType}</span>
        </div>

        <div className="mt-4 border-t border-border-subtle pt-4">
          <p className="text-sm font-bold text-text-main">{job.compensation}</p>
        </div>
      </Link>

      {uniqueStack.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {uniqueStack.map((technology) => {
            const isSelected = selectedSkills.some(
              (skill) => skill.toLowerCase() === technology.toLowerCase(),
            )

            if (onSkillClick) {
              return (
                <button
                  key={technology}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onSkillClick(technology)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
                    isSelected
                      ? 'bg-brand-light text-brand-dark border border-brand/30 font-semibold'
                      : 'bg-page-subtle text-text-muted hover:bg-brand-light hover:text-brand-dark'
                  }`}
                >
                  {technology}
                </button>
              )
            }

            return (
              <span
                key={technology}
                className="rounded-md bg-page-subtle px-2.5 py-1 text-xs font-medium text-text-muted"
              >
                {technology}
              </span>
            )
          })}
        </div>
      )}
    </article>
  )
}
