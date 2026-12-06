import { formatDate } from '@/lib/utils'
import type {
  ApplicantAchievement,
  ApplicantExperience,
  ApplicantProject,
  PostingApplicant,
} from '@/lib/recruiter-api'

export type CandidateStatus = 'applied' | 'under_review' | 'shortlisted' | 'accepted' | 'rejected'

export interface Candidate {
  id: string
  name: string
  position: string
  email: string
  headline: string
  bio?: string | null
  openToWork?: boolean
  dk24Status?: 'none' | 'pending' | 'verified' | 'rejected' | 'revoked'
  skills: string[]
  status: CandidateStatus
  appliedAt: string
  postingId?: string
  studentId?: string
  resumeUrl?: string | null
  githubUrl?: string | null
  linkedinUrl?: string | null
  portfolioUrl?: string | null
  gradYear?: number | null
  school?: string | null
  degree?: string | null
  specialization?: string | null
  gpa?: number | null
  location?: string | null
  honors?: string | null
  otherLinks?: Record<string, unknown> | null
  phone?: string | null
  projects?: ApplicantProject[]
  experiences?: ApplicantExperience[]
  achievements?: ApplicantAchievement[]
}

export function mapPostingApplicantToCandidate(
  app: PostingApplicant,
  postingTitle: string,
  postingId: string,
): Candidate {
  return {
    id: app.id,
    name: app.student.fullName,
    position: postingTitle,
    email: app.student.email,
    headline: app.student.headline ?? 'Candidate',
    bio: app.student.bio ?? null,
    openToWork: app.student.openToWork ?? false,
    dk24Status: app.student.dk24Status ?? 'none',
    skills: app.student.skills ?? [],
    status: app.status as CandidateStatus,
    appliedAt: formatDate(app.appliedAt),
    postingId,
    studentId: app.studentId,
    resumeUrl: app.student.resumeUrl,
    githubUrl: app.student.githubUrl,
    linkedinUrl: app.student.linkedinUrl,
    portfolioUrl: app.student.portfolioUrl ?? null,
    gradYear: app.student.gradYear,
    school: app.student.school ?? null,
    degree: app.student.degree ?? null,
    specialization: app.student.specialization ?? null,
    gpa: app.student.gpa ?? null,
    location: app.student.location ?? null,
    honors: app.student.honors ?? null,
    otherLinks: app.student.otherLinks ?? null,
    phone: app.student.phone ?? null,
    projects: app.student.projects ?? [],
    experiences: app.student.experiences ?? [],
    achievements: app.student.achievements ?? [],
  }
}

export const candidates: Candidate[] = []

export const dashboardMetrics = {
  activeJobs: 0,
  activeJobsDelta: '',
  totalApplicants: 0,
  applicantsDelta: '',
  pendingReviews: 0,
  pendingReviewsDelta: '',
}
