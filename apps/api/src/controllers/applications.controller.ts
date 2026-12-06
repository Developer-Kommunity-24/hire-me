import { and, asc, desc, eq, inArray } from 'drizzle-orm'
import type { Application, Database } from '@repo/db'
import {
  achievements,
  applications,
  contactDetails,
  experience,
  postings,
  projects,
  recruiters,
  skills,
  studentProfiles,
  users,
} from '@repo/db'
import { todayIST } from '../utils/date.js'
import { createNotification, sendEmail } from './notifications.controller.js'

/** A status as allowed by the `application_status` enum. */
export type ApplicationStatus = Application['status']

// ==========================================
// STATUS TRANSITIONS
// ==========================================

/**
 * Forward-only pipeline. `applied` is the entry state, never a target.
 * `accepted` and `rejected` are terminal. Stages may be skipped.
 */
const ALLOWED_TRANSITIONS: Record<ApplicationStatus, readonly ApplicationStatus[]> = {
  applied: ['under_review', 'shortlisted', 'accepted', 'rejected'],
  under_review: ['shortlisted', 'accepted', 'rejected'],
  shortlisted: ['accepted', 'rejected'],
  accepted: [],
  rejected: [],
}

/** Returns true when an application may move from `from` to `to`. */
export function isTransitionAllowed(from: ApplicationStatus, to: ApplicationStatus): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to)
}

// ==========================================
// TYPES
// ==========================================

/**
 * Signals why an application could not be created.
 *
 * `not_found`: no posting with that id exists.
 * `closed`: the posting is closed, expired, or past its deadline.
 * `duplicate`: the student already applied to this posting.
 */
export type ApplyError = 'not_found' | 'closed' | 'duplicate'

export type ApplyResult = { ok: true; data: Application } | { ok: false; error: ApplyError }

/**
 * Signals why a status update was rejected.
 *
 * `not_found`: no application with that id is owned by the caller.
 * `invalid_transition`: the target status is not reachable from the current one.
 */
export type UpdateStatusError = 'not_found' | 'invalid_transition'

export type UpdateStatusResult =
  | { ok: true; data: Application }
  | { ok: false; error: UpdateStatusError; from?: ApplicationStatus }

/** An application enriched with the posting it targets. */
export interface StudentApplication {
  id: string
  postingId: string
  status: ApplicationStatus
  appliedAt: Date
  updatedAt: Date
  posting: {
    id?: string
    title: string
    description?: string
    stack?: string[] | null
    status: string
    deadline: string | null
    location: string | null
    employmentType: string
    workArrangement?: string
    compensation?: string | null
    companyName: string
    companyUrl?: string | null
    companyMail?: string
  }
}

export interface ApplicantProject {
  id: string
  title: string
  description: string | null
  role: string | null
  contributions: string | null
  learnings: string | null
  skillsUsed: string[] | null
  liveUrl: string | null
  githubUrl: string | null
}

export interface ApplicantExperience {
  id: string
  companyName: string
  role: string
  startDate: string | null
  endDate: string | null
  contributions: string | null
}

export interface ApplicantAchievement {
  id: string
  type: 'hackathon' | 'certification' | 'award' | 'other'
  title: string
  description: string | null
  date: string | null
}

/** An application enriched with the applying student's full profile. */
export interface Applicant {
  id: string
  studentId: string
  status: ApplicationStatus
  appliedAt: Date
  updatedAt: Date
  student: {
    fullName: string
    email: string
    headline: string | null
    bio: string | null
    openToWork: boolean
    dk24Status: 'none' | 'pending' | 'verified' | 'rejected' | 'revoked'
    resumeUrl: string | null
    githubUrl: string | null
    linkedinUrl: string | null
    portfolioUrl: string | null
    gradYear: number | null
    school: string | null
    degree: string | null
    specialization: string | null
    gpa: number | null
    location: string | null
    honors: string | null
    otherLinks: Record<string, unknown> | null
    phone: string | null
    skills: string[]
    projects: ApplicantProject[]
    experiences: ApplicantExperience[]
    achievements: ApplicantAchievement[]
  }
}

// ==========================================
// CONSTRAINT ERROR DETECTION
// ==========================================

/**
 * Detects a duplicate application from the unique-index violation on
 * `idx_applications_posting_student`.
 */
function isDuplicateApplication(err: unknown): boolean {
  if (
    typeof err === 'object' &&
    err !== null &&
    'message' in err &&
    typeof (err as { message: unknown }).message === 'string'
  ) {
    return (err as { message: string }).message.includes('idx_applications_posting_student')
  }

  return false
}

// ==========================================
// NOTIFICATIONS
// ==========================================

/** Inserts a notification, swallowing failures so the caller's write stands. */
async function notifySafely(db: Database, input: Parameters<typeof createNotification>[1]) {
  try {
    await createNotification(db, input)
  } catch (err) {
    console.error('Failed to create notification', err)
  }
}

/** Sends an email notification to the applicant, swallowing failures so the caller's write stands. */
async function sendEmailSafely(
  apiKey: string | undefined,
  fromEmail: string | undefined,
  studentEmail: string,
  postingTitle: string,
  companyName: string,
  status: string,
) {
  try {
    await sendEmail(apiKey, fromEmail, studentEmail, postingTitle, companyName, status)
  } catch (err) {
    console.error('Failed to send status update email', err)
  }
}

// ==========================================
// WRITES
// ==========================================

/**
 * Creates an application from `studentId` to `postingId`, returning the reason
 * on rejection. Notifies the posting's recruiter on success.
 */
export async function applyToPosting(
  db: Database,
  studentId: string,
  postingId: string,
): Promise<ApplyResult> {
  const today = todayIST()

  const [posting] = await db
    .select({
      id: postings.id,
      recruiterId: postings.recruiterId,
      title: postings.title,
      status: postings.status,
      deadline: postings.deadline,
    })
    .from(postings)
    .where(eq(postings.id, postingId))
    .limit(1)

  if (!posting) {
    return { ok: false, error: 'not_found' }
  }

  const isOpen =
    posting.status === 'active' && (posting.deadline === null || posting.deadline >= today)

  if (!isOpen) {
    return { ok: false, error: 'closed' }
  }

  try {
    const [application] = await db.insert(applications).values({ postingId, studentId }).returning()

    if (!application) {
      throw new Error('Insert returned no rows')
    }

    const [student] = await db
      .select({ fullName: users.fullName })
      .from(users)
      .where(eq(users.id, studentId))
      .limit(1)

    await notifySafely(db, {
      userId: posting.recruiterId,
      type: 'application_received',
      payload: {
        postingId: posting.id,
        postingTitle: posting.title,
        applicantId: studentId,
        applicantName: student?.fullName ?? null,
      },
    })

    return { ok: true, data: application }
  } catch (err) {
    if (isDuplicateApplication(err)) {
      return { ok: false, error: 'duplicate' }
    }

    throw err
  }
}

export interface UpdateStatusEmailOptions {
  apiKey?: string
  fromEmail?: string
}

/**
 * Moves an application to `newStatus` when the posting is owned by
 * `recruiterId`. Returns `not_found` for unknown or unowned applications and
 * `invalid_transition` for illegal moves. Notifies the applicant on success.
 */
export async function updateApplicationStatus(
  db: Database,
  recruiterId: string,
  applicationId: string,
  newStatus: Exclude<ApplicationStatus, 'applied'>,
  emailOptions?: UpdateStatusEmailOptions,
): Promise<UpdateStatusResult> {
  const [row] = await db
    .select({
      id: applications.id,
      status: applications.status,
      studentId: applications.studentId,
      studentEmail: users.email,
      postingId: postings.id,
      postingTitle: postings.title,
      companyName: recruiters.companyName,
    })
    .from(applications)
    .innerJoin(postings, eq(applications.postingId, postings.id))
    .innerJoin(recruiters, eq(postings.recruiterId, recruiters.userId))
    .innerJoin(users, eq(applications.studentId, users.id))
    .where(and(eq(applications.id, applicationId), eq(postings.recruiterId, recruiterId)))
    .limit(1)

  if (!row) {
    return { ok: false, error: 'not_found' }
  }

  if (!isTransitionAllowed(row.status, newStatus)) {
    return { ok: false, error: 'invalid_transition', from: row.status }
  }

  const [updated] = await db
    .update(applications)
    .set({ status: newStatus, updatedAt: new Date() })
    .where(eq(applications.id, applicationId))
    .returning()

  if (!updated) {
    return { ok: false, error: 'not_found' }
  }

  await notifySafely(db, {
    userId: row.studentId,
    type: 'status_changed',
    payload: {
      postingId: row.postingId,
      postingTitle: row.postingTitle,
      company: row.companyName,
      newStatus,
    },
  })

  const apiKey =
    emailOptions?.apiKey ??
    (typeof process !== 'undefined' ? process.env?.RESEND_API_KEY : undefined)
  const fromEmail =
    emailOptions?.fromEmail ??
    (typeof process !== 'undefined' ? process.env?.RESEND_FROM_EMAIL : undefined)

  await sendEmailSafely(
    apiKey,
    fromEmail,
    row.studentEmail,
    row.postingTitle,
    row.companyName,
    newStatus,
  )

  return { ok: true, data: updated }
}

// ==========================================
// READS
// ==========================================

/** Lists the authenticated student's applications, newest first. */
export async function listOwnApplications(
  db: Database,
  studentId: string,
): Promise<StudentApplication[]> {
  const rows = await db
    .select({
      id: applications.id,
      postingId: applications.postingId,
      status: applications.status,
      appliedAt: applications.appliedAt,
      updatedAt: applications.updatedAt,
      posting: {
        id: postings.id,
        title: postings.title,
        description: postings.description,
        stack: postings.stack,
        status: postings.status,
        deadline: postings.deadline,
        location: postings.location,
        employmentType: postings.employmentType,
        workArrangement: postings.workArrangement,
        compensation: postings.compensation,
        companyName: recruiters.companyName,
        companyUrl: recruiters.companyUrl,
        companyMail: recruiters.companyMail,
      },
    })
    .from(applications)
    .innerJoin(postings, eq(applications.postingId, postings.id))
    .innerJoin(recruiters, eq(postings.recruiterId, recruiters.userId))
    .where(eq(applications.studentId, studentId))
    .orderBy(desc(applications.appliedAt))

  return rows
}

export type WithdrawApplicationError = 'not_found' | 'cannot_withdraw'

/**
 * Allows an authenticated student to withdraw their own application.
 * Deletes the application row from the applications table if in 'applied' or 'under_review' status.
 */
export async function withdrawApplication(
  db: Database,
  studentId: string,
  applicationId: string,
): Promise<{ ok: true; id: string } | { ok: false; error: WithdrawApplicationError }> {
  const [existing] = await db
    .select({ id: applications.id, status: applications.status })
    .from(applications)
    .where(and(eq(applications.id, applicationId), eq(applications.studentId, studentId)))
    .limit(1)

  if (!existing) {
    return { ok: false, error: 'not_found' }
  }

  if (existing.status !== 'applied' && existing.status !== 'under_review') {
    return { ok: false, error: 'cannot_withdraw' }
  }

  const [deleted] = await db
    .delete(applications)
    .where(and(eq(applications.id, applicationId), eq(applications.studentId, studentId)))
    .returning({ id: applications.id })

  if (!deleted) {
    return { ok: false, error: 'not_found' }
  }

  return { ok: true, id: deleted.id }
}

function parseOtherLinksRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return null
  }
  return value as Record<string, unknown>
}

function readOptionalString(record: Record<string, unknown> | null, key: string): string | null {
  const val = record?.[key]
  return typeof val === 'string' && val.trim() !== '' ? val.trim() : null
}

function readOptionalNumber(record: Record<string, unknown> | null, key: string): number | null {
  const val = record?.[key]
  if (val === undefined || val === null || val === '') return null
  const num = Number(val)
  return Number.isNaN(num) ? null : num
}

/** Lists applicants for a posting owned by `recruiterId`, or `null` otherwise. */
export async function listApplicantsForPosting(
  db: Database,
  recruiterId: string,
  postingId: string,
): Promise<Applicant[] | null> {
  const [owned] = await db
    .select({ id: postings.id })
    .from(postings)
    .where(and(eq(postings.id, postingId), eq(postings.recruiterId, recruiterId)))
    .limit(1)

  if (!owned) {
    return null
  }

  const baseRows = await db
    .select({
      id: applications.id,
      studentId: applications.studentId,
      status: applications.status,
      appliedAt: applications.appliedAt,
      updatedAt: applications.updatedAt,
      student: {
        fullName: users.fullName,
        email: users.email,
        headline: studentProfiles.headline,
        bio: studentProfiles.bio,
        openToWork: studentProfiles.openToWork,
        dk24Status: studentProfiles.dk24Status,
        resumeUrl: studentProfiles.resumeUrl,
        githubUrl: studentProfiles.githubUrl,
        linkedinUrl: studentProfiles.linkedinUrl,
        gradYear: studentProfiles.gradYear,
        otherLinks: studentProfiles.otherLinks,
      },
    })
    .from(applications)
    .innerJoin(studentProfiles, eq(applications.studentId, studentProfiles.userId))
    .innerJoin(users, eq(applications.studentId, users.id))
    .where(eq(applications.postingId, postingId))
    .orderBy(desc(applications.appliedAt))

  if (baseRows.length === 0) {
    return []
  }

  const studentIds = Array.from(new Set(baseRows.map((row) => row.studentId)))

  const [contactRows, skillRows, projectRows, experienceRows, achievementRows] = await Promise.all([
    db
      .select({
        studentId: contactDetails.studentId,
        phone: contactDetails.phone,
      })
      .from(contactDetails)
      .where(inArray(contactDetails.studentId, studentIds)),

    db
      .select({
        studentId: skills.studentId,
        skill: skills.skill,
      })
      .from(skills)
      .where(inArray(skills.studentId, studentIds))
      .orderBy(asc(skills.skill)),

    db
      .select({
        id: projects.id,
        studentId: projects.studentId,
        title: projects.title,
        description: projects.description,
        role: projects.role,
        contributions: projects.contributions,
        learnings: projects.learnings,
        skillsUsed: projects.skillsUsed,
        liveUrl: projects.liveUrl,
        githubUrl: projects.githubUrl,
      })
      .from(projects)
      .where(inArray(projects.studentId, studentIds))
      .orderBy(asc(projects.displayOrder), desc(projects.createdAt)),

    db
      .select({
        id: experience.id,
        studentId: experience.studentId,
        companyName: experience.companyName,
        role: experience.role,
        startDate: experience.startDate,
        endDate: experience.endDate,
        contributions: experience.contributions,
      })
      .from(experience)
      .where(inArray(experience.studentId, studentIds))
      .orderBy(desc(experience.startDate), desc(experience.createdAt)),

    db
      .select({
        id: achievements.id,
        studentId: achievements.studentId,
        type: achievements.type,
        title: achievements.title,
        description: achievements.description,
        date: achievements.date,
      })
      .from(achievements)
      .where(inArray(achievements.studentId, studentIds))
      .orderBy(desc(achievements.date), desc(achievements.createdAt)),
  ])

  const phoneByStudentId = new Map<string, string | null>()
  for (const row of contactRows) {
    phoneByStudentId.set(row.studentId, row.phone ?? null)
  }

  const skillsByStudentId = new Map<string, string[]>()
  for (const row of skillRows) {
    const list = skillsByStudentId.get(row.studentId) ?? []
    list.push(row.skill)
    skillsByStudentId.set(row.studentId, list)
  }

  const projectsByStudentId = new Map<string, ApplicantProject[]>()
  for (const row of projectRows) {
    const list = projectsByStudentId.get(row.studentId) ?? []
    list.push({
      id: row.id,
      title: row.title,
      description: row.description,
      role: row.role,
      contributions: row.contributions,
      learnings: row.learnings,
      skillsUsed: row.skillsUsed,
      liveUrl: row.liveUrl,
      githubUrl: row.githubUrl,
    })
    projectsByStudentId.set(row.studentId, list)
  }

  const experiencesByStudentId = new Map<string, ApplicantExperience[]>()
  for (const row of experienceRows) {
    const list = experiencesByStudentId.get(row.studentId) ?? []
    list.push({
      id: row.id,
      companyName: row.companyName,
      role: row.role,
      startDate: row.startDate,
      endDate: row.endDate,
      contributions: row.contributions,
    })
    experiencesByStudentId.set(row.studentId, list)
  }

  const achievementsByStudentId = new Map<string, ApplicantAchievement[]>()
  for (const row of achievementRows) {
    const list = achievementsByStudentId.get(row.studentId) ?? []
    list.push({
      id: row.id,
      type: row.type,
      title: row.title,
      description: row.description,
      date: row.date,
    })
    achievementsByStudentId.set(row.studentId, list)
  }

  return baseRows.map((row) => {
    const links = parseOtherLinksRecord(row.student.otherLinks)
    return {
      id: row.id,
      studentId: row.studentId,
      status: row.status,
      appliedAt: row.appliedAt,
      updatedAt: row.updatedAt,
      student: {
        fullName: row.student.fullName,
        email: row.student.email,
        headline: row.student.headline,
        bio: row.student.bio,
        openToWork: row.student.openToWork,
        dk24Status: row.student.dk24Status,
        resumeUrl: row.student.resumeUrl,
        githubUrl: row.student.githubUrl,
        linkedinUrl: row.student.linkedinUrl,
        portfolioUrl: readOptionalString(links, 'portfolioUrl'),
        gradYear: row.student.gradYear,
        school: readOptionalString(links, 'school'),
        degree: readOptionalString(links, 'degree'),
        specialization: readOptionalString(links, 'specialization'),
        gpa: readOptionalNumber(links, 'gpa'),
        location: readOptionalString(links, 'location'),
        honors: readOptionalString(links, 'honors'),
        otherLinks: links,
        phone: phoneByStudentId.get(row.studentId) ?? null,
        skills: skillsByStudentId.get(row.studentId) ?? [],
        projects: projectsByStudentId.get(row.studentId) ?? [],
        experiences: experiencesByStudentId.get(row.studentId) ?? [],
        achievements: achievementsByStudentId.get(row.studentId) ?? [],
      },
    }
  })
}
