import { and, asc, desc, eq, inArray, isNull, or, sql } from 'drizzle-orm'
import {
  badgeRevocation,
  clubMemberships,
  studentProfiles,
  users,
  verificationRequests,
} from '@repo/db'
import type { Database, ClubMembership } from '@repo/db'
import { grantDk24BadgeForMembership } from './verification.controller.js'

const ACTIVE_CLUB_MEMBER = eq(clubMemberships.isActive, true)

export interface ClubMemberResponse {
  id: string
  clubId: string
  fullName: string
  usn: string
  email: string
  role: string
  addedAt: Date | string | null
  userId: string | null
  isVerified?: boolean
}

export function normalizeMemberInput(input: AddMemberInput | EditMemberInput): {
  fullName: string
  usn: string
  email: string
} {
  const fullName = input.fullName?.trim() ?? ''
  const usn = input.usn?.trim().toUpperCase() ?? ''
  const email = input.email?.trim().toLowerCase() ?? ''

  return { fullName, usn, email }
}

function toClubMemberResponse(
  member: Pick<
    ClubMembership,
    'id' | 'clubId' | 'fullName' | 'usn' | 'email' | 'role' | 'addedAt' | 'userId'
  >,
  isVerified = false,
): ClubMemberResponse {
  return {
    id: member.id,
    clubId: member.clubId,
    fullName: member.fullName,
    usn: member.usn,
    email: member.email,
    role: member.role,
    addedAt: member.addedAt,
    userId: member.userId,
    isVerified,
  }
}

// ==========================================
// TYPES
// ==========================================

export interface AddMemberInput {
  fullName: string
  usn: string
  email: string
}

export interface EditMemberInput {
  fullName?: string
  usn?: string
  email?: string
}

/**
 * Signals why a write was rejected.
 *
 * `duplicate_usn`   — a row with the same (club_id, usn) already exists.
 * `duplicate_email` — a row with the same (club_id, email) already exists.
 * `not_found`       — the targeted membership id does not exist in this club.
 */
export type MemberWriteError = 'duplicate_usn' | 'duplicate_email' | 'not_found'

export type MemberWriteResult<T> = { ok: true; data: T } | { ok: false; error: MemberWriteError }

// ==========================================
// CONSTRAINT ERROR DETECTION
// ==========================================

/**
 * Maps a Postgres unique-constraint violation to a domain error.
 *
 * Both indexes live on `club_memberships`:
 *   idx_club_memberships_usn_active   → (club_id, usn)
 *   idx_club_memberships_email_active → (club_id, email)
 */
function classifyConstraintError(err: unknown): MemberWriteError | null {
  if (
    typeof err === 'object' &&
    err !== null &&
    'message' in err &&
    typeof (err as { message: unknown }).message === 'string'
  ) {
    const msg = (err as { message: string }).message

    if (msg.includes('idx_club_memberships_usn_active')) {
      return 'duplicate_usn'
    }

    if (msg.includes('idx_club_memberships_email_active')) {
      return 'duplicate_email'
    }
  }

  return null
}

// ==========================================
// READS
// ==========================================

/**
 * Returns all members of a club ordered by full name ascending.
 *
 * @param db     - Request-scoped Drizzle client.
 * @param clubId - The club whose members to list.
 */
export async function listClubMembers(db: Database, clubId: string): Promise<ClubMemberResponse[]> {
  const members = await db
    .select({
      id: clubMemberships.id,
      clubId: clubMemberships.clubId,
      fullName: clubMemberships.fullName,
      usn: clubMemberships.usn,
      email: clubMemberships.email,
      role: clubMemberships.role,
      addedAt: clubMemberships.addedAt,
      userId: clubMemberships.userId,
      dk24Status: studentProfiles.dk24Status,
    })
    .from(clubMemberships)
    .leftJoin(studentProfiles, eq(clubMemberships.userId, studentProfiles.userId))
    .where(and(eq(clubMemberships.clubId, clubId), ACTIVE_CLUB_MEMBER))
    .orderBy(asc(clubMemberships.fullName))

  if (members.length === 0) {
    return []
  }

  const activeRevocations = await db
    .select({ clubMembershipId: badgeRevocation.clubMembershipId })
    .from(badgeRevocation)
    .where(
      and(
        inArray(
          badgeRevocation.clubMembershipId,
          members.map((m) => m.id),
        ),
        isNull(badgeRevocation.resolvedAt),
      ),
    )
  const revokedMembershipIds = new Set(activeRevocations.map((r) => r.clubMembershipId))

  const unlinkedEmails = Array.from(
    new Set(
      members
        .filter((m) => m.userId === null)
        .map((m) => m.email.trim().toLowerCase())
        .filter(Boolean),
    ),
  )

  const blockedUnlinkedEmails = new Set<string>()
  if (unlinkedEmails.length > 0) {
    const matchingAccounts = await db
      .select({
        email: users.email,
        dk24Status: studentProfiles.dk24Status,
        revocationId: badgeRevocation.id,
      })
      .from(users)
      .leftJoin(studentProfiles, eq(users.id, studentProfiles.userId))
      .leftJoin(
        badgeRevocation,
        and(eq(badgeRevocation.studentId, users.id), isNull(badgeRevocation.resolvedAt)),
      )
      .where(inArray(sql`lower(trim(${users.email}))`, unlinkedEmails))

    for (const account of matchingAccounts) {
      if (
        account.revocationId !== null ||
        account.dk24Status === 'revoked' ||
        account.dk24Status === 'rejected'
      ) {
        blockedUnlinkedEmails.add(account.email.trim().toLowerCase())
      }
    }
  }

  return members.map((m) => {
    const isRevoked = revokedMembershipIds.has(m.id)
    const isBlockedByEmail =
      m.userId === null && blockedUnlinkedEmails.has(m.email.trim().toLowerCase())
    const isVerified =
      !isRevoked && !isBlockedByEmail && (m.userId === null || m.dk24Status === 'verified')
    return toClubMemberResponse(m, isVerified)
  })
}

async function linkAndGrantBadgeForMember(
  db: Database,
  clubId: string,
  member: ClubMembership,
): Promise<ClubMemberResponse> {
  const normalizedEmail = member.email.trim().toLowerCase()
  const normalizedUsn = member.usn.trim().toUpperCase()
  let targetStudentId: string | null = member.userId

  if (!targetStudentId) {
    const [matchedUser] = await db
      .select({ id: users.id, roles: users.roles })
      .from(users)
      .where(sql`lower(trim(${users.email})) = ${normalizedEmail}`)
      .limit(1)

    if (matchedUser && matchedUser.roles.includes('student')) {
      targetStudentId = matchedUser.id
    }
  }

  if (!targetStudentId) {
    const [pendingRequest] = await db
      .select({ studentId: verificationRequests.studentId })
      .from(verificationRequests)
      .where(
        and(
          sql`upper(trim(${verificationRequests.usn})) = ${normalizedUsn}`,
          isNull(verificationRequests.appliedAt),
          or(eq(verificationRequests.clubId, clubId), isNull(verificationRequests.clubId)),
        ),
      )
      .orderBy(desc(verificationRequests.submittedAt))
      .limit(1)

    if (pendingRequest) {
      targetStudentId = pendingRequest.studentId
    }
  }

  if (!targetStudentId) {
    return toClubMemberResponse(member, true)
  }

  const [activeRevocation] = await db
    .select({
      id: badgeRevocation.id,
      clubMembershipId: badgeRevocation.clubMembershipId,
    })
    .from(badgeRevocation)
    .where(and(eq(badgeRevocation.studentId, targetStudentId), isNull(badgeRevocation.resolvedAt)))
    .limit(1)

  if (activeRevocation) {
    let isStaleClubDeletion = false

    if (activeRevocation.clubMembershipId) {
      const [revokedMembership] = await db
        .select({
          isActive: clubMemberships.isActive,
          clubId: clubMemberships.clubId,
        })
        .from(clubMemberships)
        .where(eq(clubMemberships.id, activeRevocation.clubMembershipId))
        .limit(1)

      if (revokedMembership && !revokedMembership.isActive && revokedMembership.clubId === clubId) {
        isStaleClubDeletion = true
      }
    }

    if (!isStaleClubDeletion) {
      return toClubMemberResponse(member, false)
    }

    const staleRevocations = await db
      .select({ id: badgeRevocation.id })
      .from(badgeRevocation)
      .innerJoin(clubMemberships, eq(badgeRevocation.clubMembershipId, clubMemberships.id))
      .where(
        and(
          eq(badgeRevocation.studentId, targetStudentId),
          isNull(badgeRevocation.resolvedAt),
          eq(clubMemberships.clubId, clubId),
          eq(clubMemberships.isActive, false),
        ),
      )

    if (staleRevocations.length > 0) {
      await db
        .update(badgeRevocation)
        .set({
          resolvedAt: new Date(),
          resolution: 'Cleared on club roster re-addition',
        })
        .where(
          inArray(
            badgeRevocation.id,
            staleRevocations.map((r) => r.id),
          ),
        )
    }

    const [remainingRevocation] = await db
      .select({ id: badgeRevocation.id })
      .from(badgeRevocation)
      .where(
        and(eq(badgeRevocation.studentId, targetStudentId), isNull(badgeRevocation.resolvedAt)),
      )
      .limit(1)

    if (remainingRevocation) {
      return toClubMemberResponse(member, false)
    }
  }

  await grantDk24BadgeForMembership(db, {
    studentId: targetStudentId,
    membershipId: member.id,
    clubId,
    usn: normalizedUsn,
  })

  return toClubMemberResponse({ ...member, userId: targetStudentId }, true)
}

// ==========================================
// WRITES
// ==========================================

/**
 * Inserts a new club membership record and immediately awards the DK24
 * verified badge if a matching student account (or pending verification
 * request) already exists without an active badge revocation.
 *
 * `role` always defaults to `'member'` — the API does not expose role
 * assignment. If the student registers later with the same email, their
 * membership is automatically linked and verified on onboarding/profile load.
 *
 * @returns The inserted row on success, or a domain error on constraint
 *   violation.
 */
export async function addClubMember(
  db: Database,
  clubId: string,
  input: AddMemberInput,
): Promise<MemberWriteResult<ClubMemberResponse>> {
  const normalized = normalizeMemberInput(input)

  let member: ClubMembership | undefined

  try {
    const [inserted] = await db
      .insert(clubMemberships)
      .values({
        clubId,
        fullName: normalized.fullName,
        usn: normalized.usn,
        email: normalized.email,
      })
      .returning()

    member = inserted
  } catch (err) {
    const constraintError = classifyConstraintError(err)

    if (constraintError) {
      return { ok: false, error: constraintError }
    }

    throw err
  }

  if (!member) {
    throw new Error('Insert returned no rows')
  }

  const response = await linkAndGrantBadgeForMember(db, clubId, member)
  return { ok: true, data: response }
}

/**
 * Updates one or more fields on an existing membership within the caller's club.
 *
 * The `clubId` guard in the WHERE clause ensures a volunteer cannot edit a
 * member belonging to a different club even if they supply a valid membership
 * id from another club.
 *
 * @returns The updated row on success, a `not_found` error when the membership
 *   does not exist in this club, or a duplicate error on constraint violation.
 */
export async function editClubMember(
  db: Database,
  clubId: string,
  memberId: string,
  input: EditMemberInput,
): Promise<MemberWriteResult<ClubMemberResponse>> {
  const normalized = normalizeMemberInput(input)

  try {
    const [member] = await db
      .update(clubMemberships)
      .set({
        ...(input.fullName !== undefined ? { fullName: normalized.fullName } : {}),
        ...(input.usn !== undefined ? { usn: normalized.usn } : {}),
        ...(input.email !== undefined ? { email: normalized.email } : {}),
      })
      .where(
        and(
          eq(clubMemberships.id, memberId),
          eq(clubMemberships.clubId, clubId),
          ACTIVE_CLUB_MEMBER,
        ),
      )
      .returning()

    if (!member) {
      return { ok: false, error: 'not_found' }
    }

    if (member.userId === null) {
      const response = await linkAndGrantBadgeForMember(db, clubId, member)
      return { ok: true, data: response }
    }

    const [profile] = await db
      .select({ dk24Status: studentProfiles.dk24Status })
      .from(studentProfiles)
      .where(eq(studentProfiles.userId, member.userId))
      .limit(1)

    const [activeRevocation] = await db
      .select({ id: badgeRevocation.id })
      .from(badgeRevocation)
      .where(
        and(eq(badgeRevocation.clubMembershipId, member.id), isNull(badgeRevocation.resolvedAt)),
      )
      .limit(1)

    const isVerified = !activeRevocation && profile?.dk24Status === 'verified'
    return { ok: true, data: toClubMemberResponse(member, isVerified) }
  } catch (err) {
    const constraintError = classifyConstraintError(err)

    if (constraintError) {
      return { ok: false, error: constraintError }
    }

    throw err
  }
}

/**
 * Deletes a membership within the caller's club.
 *
 * The `clubId` guard in the WHERE clause provides the same cross-club
 * protection as `editClubMember`.
 *
 * When the deleted member has a linked user account (`userId` is set), a
 * `badge_revocation` record is written before the row is removed so that
 * the deletion is auditable. Members without a linked account are removed
 * without a revocation entry because `badge_revocation.student_id` is NOT
 * NULL and requires an existing `student_profiles` row.
 *
 * @returns `true` when a row was deleted, `false` when no matching row was
 *   found in this club.
 */
export async function deleteClubMember(
  db: Database,
  clubId: string,
  memberId: string,
): Promise<boolean> {
  const [membership] = await db
    .select()
    .from(clubMemberships)
    .where(
      and(eq(clubMemberships.id, memberId), eq(clubMemberships.clubId, clubId), ACTIVE_CLUB_MEMBER),
    )
    .limit(1)

  if (!membership) {
    return false
  }

  await db
    .update(clubMemberships)
    .set({
      isActive: false,
    })
    .where(
      and(eq(clubMemberships.id, memberId), eq(clubMemberships.clubId, clubId), ACTIVE_CLUB_MEMBER),
    )

  if (membership.userId) {
    const [profile] = await db
      .select({ userId: studentProfiles.userId })
      .from(studentProfiles)
      .where(eq(studentProfiles.userId, membership.userId))
      .limit(1)

    if (profile) {
      const now = new Date()
      await db.insert(badgeRevocation).values({
        studentId: membership.userId,
        clubMembershipId: membership.id,
        resolvedAt: now,
        resolution: 'Removed from club roster',
      })

      const [otherActiveMembership] = await db
        .select({ id: clubMemberships.id })
        .from(clubMemberships)
        .where(and(eq(clubMemberships.userId, membership.userId), ACTIVE_CLUB_MEMBER))
        .limit(1)

      if (!otherActiveMembership) {
        const [unresolvedRevocation] = await db
          .select({ id: badgeRevocation.id })
          .from(badgeRevocation)
          .where(
            and(
              eq(badgeRevocation.studentId, membership.userId),
              isNull(badgeRevocation.resolvedAt),
            ),
          )
          .limit(1)

        if (!unresolvedRevocation) {
          await db
            .update(studentProfiles)
            .set({
              dk24Status: 'none',
              updatedAt: now,
            })
            .where(eq(studentProfiles.userId, membership.userId))
        }
      }

      await db
        .update(verificationRequests)
        .set({
          autoMatched: false,
          appliedAt: null,
        })
        .where(
          and(
            eq(verificationRequests.studentId, membership.userId),
            eq(verificationRequests.matchedClubMembershipId, membership.id),
          ),
        )
    }
  }

  return true
}
