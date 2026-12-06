'use client'

import { useEffect } from 'react'
import {
  Award,
  Briefcase,
  ExternalLink,
  FileText,
  FolderGit2,
  Globe,
  GraduationCap,
  Mail,
  MapPin,
  Phone,
  X,
} from 'lucide-react'
import { FaGithub, FaLinkedin } from 'react-icons/fa'
import Dk24VerifiedBadge from '@/components/common/Dk24VerifiedBadge'
import { StatusBadge } from '@/components/common/StatusBadge'
import { formatExperienceDate } from '@/components/student-profile/api'
import UserAvatar from '@/components/student-profile/UserAvatar'
import { formatDuration } from '@/components/student-profile/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { formatDate } from '@/lib/utils'
import type { Candidate } from '../data'

const RESERVED_OTHER_LINK_KEYS = new Set([
  'school',
  'degree',
  'gpa',
  'specialization',
  'portfolioUrl',
  'location',
  'honors',
  'avatarKey',
  'photoUrl',
  'photo',
])

const ACHIEVEMENT_TYPE_LABELS: Record<'hackathon' | 'certification' | 'award' | 'other', string> = {
  hackathon: 'Hackathon',
  certification: 'Certification',
  award: 'Award',
  other: 'Achievement',
}

function humanizeLinkLabel(key: string): string {
  const label = key
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .replace(/\burl\b/gi, '')
    .trim()

  if (!label) return key
  return label.charAt(0).toUpperCase() + label.slice(1)
}

function extractExtraLinks(
  otherLinks: Record<string, unknown> | null | undefined,
): Array<{ label: string; url: string }> {
  if (!otherLinks) return []

  return Object.entries(otherLinks)
    .filter(
      ([key, value]) =>
        !RESERVED_OTHER_LINK_KEYS.has(key) && typeof value === 'string' && value.trim() !== '',
    )
    .map(([key, value]) => ({
      label: humanizeLinkLabel(key),
      url: (value as string).trim(),
    }))
}

function formatExperiencePeriod(startDate: string | null, endDate: string | null): string {
  const startLabel = formatExperienceDate(startDate)
  const endLabel = endDate ? formatExperienceDate(endDate) : 'Present'
  const duration = startDate ? formatDuration(startDate, endDate ?? undefined) : ''

  if (!startLabel && !endDate) return ''
  const range = startLabel ? `${startLabel} – ${endLabel}` : endLabel
  return duration ? `${range} (${duration})` : range
}

interface ApplicantProfileModalProps {
  candidate: Candidate | null
  onClose: () => void
}

export default function ApplicantProfileModal({ candidate, onClose }: ApplicantProfileModalProps) {
  useEffect(() => {
    if (!candidate) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [candidate, onClose])

  if (!candidate) {
    return null
  }

  const extraLinks = extractExtraLinks(candidate.otherLinks)
  const projects = candidate.projects ?? []
  const experiences = candidate.experiences ?? []
  const achievements = candidate.achievements ?? []
  const skills = candidate.skills ?? []
  const hasContactOrLinks = Boolean(
    candidate.phone ||
    candidate.resumeUrl ||
    candidate.githubUrl ||
    candidate.linkedinUrl ||
    candidate.portfolioUrl ||
    extraLinks.length > 0,
  )
  const hasAcademics = Boolean(
    candidate.school ||
    candidate.degree ||
    candidate.specialization ||
    (candidate.gpa !== null && candidate.gpa !== undefined) ||
    candidate.gradYear ||
    candidate.location ||
    candidate.honors,
  )

  const hasLeftColumn = Boolean(candidate.bio || experiences.length > 0 || projects.length > 0)
  const hasRightColumn = Boolean(hasAcademics || skills.length > 0 || achievements.length > 0)

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${candidate.name} profile`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl rounded-2xl bg-white p-4 sm:p-5 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Header & Application Summary */}
        <div className="flex flex-col gap-3 border-b border-slate-100 pb-3.5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <UserAvatar
                name={candidate.name}
                userId={candidate.studentId || candidate.id}
                email={candidate.email}
                size="48"
                round={false}
                className="rounded-xl shadow-xs shrink-0"
              />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg sm:text-xl font-bold text-text-main break-words">
                    {candidate.name}
                  </h2>
                  {candidate.dk24Status === 'verified' && (
                    <Dk24VerifiedBadge size="sm" label="DK24 Verified" />
                  )}
                  {candidate.openToWork && <Badge variant="outline">Available</Badge>}
                </div>
                {candidate.headline && (
                  <p className="mt-0.5 text-xs sm:text-sm text-text-muted">{candidate.headline}</p>
                )}
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-muted">
                  {candidate.gradYear && <span>Graduation Year: {candidate.gradYear}</span>}
                  {candidate.location && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" />
                      {candidate.location}
                    </span>
                  )}
                  {candidate.phone && (
                    <a
                      href={`tel:${candidate.phone}`}
                      className="inline-flex items-center gap-1 text-slate-700 font-medium hover:underline"
                    >
                      <Phone className="w-3.5 h-3.5 text-emerald-600" />
                      {candidate.phone}
                    </a>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-start gap-2.5 shrink-0">
              <div className="hidden sm:flex items-center gap-2.5 rounded-xl bg-slate-50 px-3 py-2 border border-slate-200">
                <div className="text-right">
                  <p className="text-[10px] font-bold text-text-muted uppercase tracking-wider">
                    Applied For
                  </p>
                  <p className="text-xs font-semibold text-text-main">{candidate.position}</p>
                  <p className="text-[11px] text-text-muted">Applied {candidate.appliedAt}</p>
                </div>
                <StatusBadge status={candidate.status} />
              </div>

              <button
                type="button"
                onClick={onClose}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-border-subtle bg-white text-text-muted transition-all hover:bg-slate-50 hover:text-text-main hover:border-slate-300 active:scale-95 shadow-2xs cursor-pointer"
                aria-label="Close candidate details"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="flex sm:hidden flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 border border-slate-200">
            <div>
              <p className="text-[10px] font-bold text-text-muted uppercase tracking-wider">
                Applied For
              </p>
              <p className="text-xs font-semibold text-text-main">{candidate.position}</p>
              <p className="text-[11px] text-text-muted">Applied {candidate.appliedAt}</p>
            </div>
            <StatusBadge status={candidate.status} />
          </div>

          {hasContactOrLinks &&
            (candidate.resumeUrl ||
              candidate.githubUrl ||
              candidate.linkedinUrl ||
              candidate.portfolioUrl ||
              extraLinks.length > 0) && (
              <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
                {candidate.githubUrl && (
                  <a
                    href={candidate.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="GitHub Profile"
                    title="GitHub Profile"
                    className="inline-flex items-center justify-center p-0.5 text-slate-700 transition-colors hover:text-slate-900"
                  >
                    <FaGithub className="w-4 h-4" aria-hidden="true" />
                  </a>
                )}
                {candidate.linkedinUrl && (
                  <a
                    href={candidate.linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="LinkedIn Profile"
                    title="LinkedIn Profile"
                    className="inline-flex items-center justify-center p-0.5 text-[#0a66c2] transition-opacity hover:opacity-80"
                  >
                    <FaLinkedin className="w-4 h-4" aria-hidden="true" />
                  </a>
                )}
                {candidate.resumeUrl && (
                  <a
                    href={candidate.resumeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-brand transition-colors hover:bg-slate-50"
                  >
                    <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                    View Resume
                  </a>
                )}
                {candidate.portfolioUrl && (
                  <a
                    href={candidate.portfolioUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                  >
                    <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                    Portfolio
                  </a>
                )}
                {extraLinks.map((link) => (
                  <a
                    key={`${link.label}-${link.url}`}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                  >
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    {link.label}
                  </a>
                ))}
              </div>
            )}
        </div>

        {/* Main Two-Column Profile Content */}
        {(hasLeftColumn || hasRightColumn) && (
          <div
            className={
              hasLeftColumn && hasRightColumn
                ? 'grid grid-cols-1 lg:grid-cols-[1.3fr_0.95fr] gap-4 items-start'
                : 'space-y-3.5'
            }
          >
            {hasLeftColumn && (
              <div className="space-y-3.5 min-w-0">
                {/* Bio / About */}
                {candidate.bio && (
                  <section className="space-y-1">
                    <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                      About
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                      {candidate.bio}
                    </p>
                  </section>
                )}

                {/* Experience */}
                {experiences.length > 0 && (
                  <section className="space-y-2">
                    <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                      <Briefcase className="w-3.5 h-3.5 text-brand" />
                      Experience ({experiences.length})
                    </h3>
                    <div className="space-y-2">
                      {experiences.map((exp) => {
                        const period = formatExperiencePeriod(exp.startDate, exp.endDate)
                        return (
                          <div
                            key={exp.id}
                            className="p-3 rounded-xl border border-slate-100 bg-slate-50/60 space-y-1"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="text-sm font-bold text-slate-800">{exp.role}</p>
                              {period && (
                                <span className="text-[11px] font-medium text-slate-500">
                                  {period}
                                </span>
                              )}
                            </div>
                            <p className="text-xs font-semibold text-slate-600">
                              {exp.companyName}
                            </p>
                            {exp.contributions && (
                              <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line pt-0.5">
                                {exp.contributions}
                              </p>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  </section>
                )}

                {/* Projects */}
                {projects.length > 0 && (
                  <section className="space-y-2">
                    <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                      <FolderGit2 className="w-3.5 h-3.5 text-brand" />
                      Projects ({projects.length})
                    </h3>
                    <div className="space-y-2">
                      {projects.map((project) => (
                        <div
                          key={project.id}
                          className="p-3 rounded-xl border border-slate-100 bg-slate-50/60 space-y-1"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <span className="text-sm font-bold text-slate-800">
                                {project.title}
                              </span>
                              {project.role && (
                                <span className="ml-2 text-xs text-slate-500">
                                  • {project.role}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2.5">
                              {project.githubUrl && (
                                <a
                                  href={project.githubUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-xs text-slate-600 hover:text-slate-900 inline-flex items-center gap-1 font-medium"
                                >
                                  <FaGithub className="w-3.5 h-3.5" aria-hidden="true" />
                                  Code
                                </a>
                              )}
                              {project.liveUrl && (
                                <a
                                  href={project.liveUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-xs text-brand hover:underline inline-flex items-center gap-1 font-semibold"
                                >
                                  <ExternalLink className="w-3 h-3" />
                                  Demo
                                </a>
                              )}
                            </div>
                          </div>
                          {project.description && (
                            <p className="text-xs text-slate-600 leading-relaxed">
                              {project.description}
                            </p>
                          )}
                          {project.contributions && (
                            <p className="text-xs text-slate-600 leading-relaxed">
                              <span className="font-semibold text-slate-700">Contributions: </span>
                              {project.contributions}
                            </p>
                          )}
                          {project.learnings && (
                            <p className="text-xs text-slate-600 leading-relaxed">
                              <span className="font-semibold text-slate-700">Learnings: </span>
                              {project.learnings}
                            </p>
                          )}
                          {project.skillsUsed && project.skillsUsed.length > 0 && (
                            <div className="flex flex-wrap gap-1 pt-0.5">
                              {project.skillsUsed.map((skill) => (
                                <span
                                  key={skill}
                                  className="text-[10px] px-1.5 py-0.5 rounded bg-white text-slate-600 border border-slate-200"
                                >
                                  {skill}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </section>
                )}
              </div>
            )}

            {hasRightColumn && (
              <div className="space-y-3.5 min-w-0">
                {/* Academics */}
                {hasAcademics && (
                  <section className="space-y-1.5">
                    <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                      <GraduationCap className="w-3.5 h-3.5 text-brand" />
                      Academics
                    </h3>
                    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2 rounded-xl border border-slate-100 bg-slate-50/60 p-3 text-xs">
                      {candidate.school && (
                        <div>
                          <dt className="text-slate-500">School / College</dt>
                          <dd className="font-semibold text-slate-800 mt-0.5">
                            {candidate.school}
                          </dd>
                        </div>
                      )}
                      {candidate.degree && (
                        <div>
                          <dt className="text-slate-500">Degree</dt>
                          <dd className="font-semibold text-slate-800 mt-0.5">
                            {candidate.degree}
                          </dd>
                        </div>
                      )}
                      {candidate.specialization && (
                        <div>
                          <dt className="text-slate-500">Specialization</dt>
                          <dd className="font-semibold text-slate-800 mt-0.5">
                            {candidate.specialization}
                          </dd>
                        </div>
                      )}
                      {candidate.gpa !== null && candidate.gpa !== undefined && (
                        <div>
                          <dt className="text-slate-500">GPA</dt>
                          <dd className="font-semibold text-slate-800 mt-0.5">{candidate.gpa}</dd>
                        </div>
                      )}
                      {candidate.gradYear && (
                        <div>
                          <dt className="text-slate-500">Expected Graduation</dt>
                          <dd className="font-semibold text-slate-800 mt-0.5">
                            Class of {candidate.gradYear}
                          </dd>
                        </div>
                      )}
                      {candidate.honors && (
                        <div className="sm:col-span-2">
                          <dt className="text-slate-500">Honors</dt>
                          <dd className="font-semibold text-slate-800 mt-0.5">
                            {candidate.honors}
                          </dd>
                        </div>
                      )}
                    </dl>
                  </section>
                )}

                {/* Skills */}
                {skills.length > 0 && (
                  <section className="space-y-1.5">
                    <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                      Skills
                    </h3>
                    <div className="flex flex-wrap gap-1.5">
                      {skills.map((skill) => (
                        <span
                          key={skill}
                          className="px-2.5 py-0.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </section>
                )}

                {/* Achievements */}
                {achievements.length > 0 && (
                  <section className="space-y-1.5">
                    <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                      <Award className="w-3.5 h-3.5 text-brand" />
                      Achievements ({achievements.length})
                    </h3>
                    <div className="space-y-2">
                      {achievements.map((achievement) => (
                        <div
                          key={achievement.id}
                          className="p-2.5 rounded-xl border border-slate-100 bg-slate-50/60 space-y-1"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-xs font-bold text-slate-800">
                                {achievement.title}
                              </span>
                              <Badge variant="outline">
                                {ACHIEVEMENT_TYPE_LABELS[achievement.type] ?? 'Achievement'}
                              </Badge>
                            </div>
                            {achievement.date && (
                              <span className="text-[11px] text-slate-500">
                                {formatDate(achievement.date) || achievement.date}
                              </span>
                            )}
                          </div>
                          {achievement.description && (
                            <p className="text-xs text-slate-600 leading-relaxed">
                              {achievement.description}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </section>
                )}
              </div>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-3">
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            Close
          </Button>
          {candidate.email && (
            <Button asChild size="sm">
              <a href={`mailto:${candidate.email}`}>
                <Mail className="w-3.5 h-3.5 mr-1.5" />
                Send Email
              </a>
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
