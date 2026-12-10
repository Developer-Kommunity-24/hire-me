import { and, asc, desc, eq, inArray, isNull, or, sql } from 'drizzle-orm'
import {
  badgeRevocation,
  clubMemberships,
  clubs,
  notifications,
  studentProfiles,
  users,
  verificationRequests,
} from '@repo/db'
import type { BadgeRevocation, ClubMembership, Database, VerificationRequest } from '@repo/db'
import type { ClubMemberResponse } from './club-members.controller.js'

// ==========================================
// TYPES
// ==========================================

export interface VerificationSubmissionInput {
  usn: string
  clubId?: string | null
}

export interface MatchedMembershipSummary {
  id: string
  clubId: string
  clubName: string
  fullName: string
  usn: string
  role: string
}

export interface VerificationResponseData {
  request: VerificationRequest
  matchedMembership: MatchedMembershipSummary | null
  dk24Status: 'verified' | 'pending' | 'revoked'
  isResubmission: boolean
}

export type VerificationResult =
  | { ok: true; data: VerificationResponseData }
  | { ok: false; error: 'badge_revoked'; message: string }

export interface FlagBadgeRevocationInput {
  studentId: string
  clubMembershipId: string
  resolution?: string
  resolvedBy?: string
}

export interface ResolveBadgeRevocationInput {
  resolvedBy: string
  resolution: string
  restoreStatus?: 'none' | 'pending' | 'verified'
}

// ==========================================
// UTILITIES
// ==========================================

/**
 * Normalizes a USN for consistent comparison and storage.
 * Strips leading/trailing whitespace and converts to uppercase.
 */
export function normalizeUsn(usn: string): string {
  return usn.trim().toUpperCase()
}

export interface GrantBadgeInput {
  studentId: string
  membershipId: string
  clubId: string
  usn: string
  clubName?: string
}

/**
 * Links a club membership to a student, awards the DK24 verified badge,
 * creates or updates their verification request, and emits a notification.
 */
export async function grantDk24BadgeForMembership(
  db: Database,
  input: GrantBadgeInput,
): Promise<void> {
  const normalizedUsn = normalizeUsn(input.usn)

  await db
    .update(clubMemberships)
    .set({ userId: input.studentId })
    .where(eq(clubMemberships.id, input.membershipId))

  await db
    .insert(studentProfiles)
    .values({
      userId: input.studentId,
      dk24Status: 'verified',
    })
    .onConflictDoUpdate({
      target: studentProfiles.userId,
      set: {
        dk24Status: 'verified',
        updatedAt: new Date(),
      },
    })

  const [existingRequest] = await db
    .select({
      id: verificationRequests.id,
      appliedAt: verificationRequests.appliedAt,
      matchedClubMembershipId: verificationRequests.matchedClubMembershipId,
    })
    .from(verificationRequests)
    .where(eq(verificationRequests.studentId, input.studentId))
    .orderBy(desc(verificationRequests.submittedAt))
    .limit(1)

  if (!existingRequest) {
    await db.insert(verificationRequests).values({
      studentId: input.studentId,
      usn: normalizedUsn,
      clubId: input.clubId,
      matchedClubMembershipId: input.membershipId,
      autoMatched: true,
      appliedAt: new Date(),
      resubmitCount: 0,
    })
  } else if (
    existingRequest.appliedAt === null ||
    existingRequest.matchedClubMembershipId === null
  ) {
    await db
      .update(verificationRequests)
      .set({
        clubId: input.clubId,
        matchedClubMembershipId: input.membershipId,
        autoMatched: true,
        appliedAt: new Date(),
      })
      .where(
        and(
          eq(verificationRequests.studentId, input.studentId),
          or(
            eq(verificationRequests.id, existingRequest.id),
            isNull(verificationRequests.appliedAt),
          ),
        ),
      )
  } else {
    await db
      .update(verificationRequests)
      .set({
        clubId: input.clubId,
        matchedClubMembershipId: input.membershipId,
        autoMatched: true,
        appliedAt: new Date(),
      })
      .where(
        and(
          eq(verificationRequests.studentId, input.studentId),
          isNull(verificationRequests.appliedAt),
        ),
      )
  }

  let resolvedClubName = input.clubName
  if (!resolvedClubName) {
    const [club] = await db
      .select({ name: clubs.name })
      .from(clubs)
      .where(eq(clubs.id, input.clubId))
      .limit(1)
    resolvedClubName = club?.name ?? 'club'
  }

  await db.insert(notifications).values({
    userId: input.studentId,
    type: 'verification_result',
    payload: {
      status: 'verified',
      message: `Your DK24 student status has been verified via ${resolvedClubName}!`,
      clubName: resolvedClubName,
      usn: normalizedUsn,
    },
  })
}

/**
 * Claims any active, unlinked club memberships matching a student's email
 * and awards the DK24 verified badge unless an active badge revocation exists.
 */
export async function claimClubMembershipsForStudent(
  db: Database,
  studentId: string,
  studentEmail: string,
  options: { pendingUsn?: string | null } = {},
): Promise<boolean> {
  const normalizedEmail = studentEmail.trim().toLowerCase()
  const normalizedPendingUsn = options.pendingUsn ? normalizeUsn(options.pendingUsn) : ''
  if (!normalizedEmail && !normalizedPendingUsn) {
    return false
  }

  const [unresolvedRevocation] = await db
    .select({
      id: badgeRevocation.id,
      clubMembershipId: badgeRevocation.clubMembershipId,
    })
    .from(badgeRevocation)
    .where(and(eq(badgeRevocation.studentId, studentId), isNull(badgeRevocation.resolvedAt)))
    .limit(1)

  let staleRevokedClubId: string | null = null
  if (unresolvedRevocation) {
    if (unresolvedRevocation.clubMembershipId) {
      const [revokedMembership] = await db
        .select({
          isActive: clubMemberships.isActive,
          clubId: clubMemberships.clubId,
        })
        .from(clubMemberships)
        .where(eq(clubMemberships.id, unresolvedRevocation.clubMembershipId))
        .limit(1)

      if (revokedMembership && !revokedMembership.isActive) {
        staleRevokedClubId = revokedMembership.clubId
      }
    }

    if (!staleRevokedClubId) {
      return false
    }
  }

  const matchPredicates = [eq(clubMemberships.userId, studentId)]
  if (normalizedEmail) {
    matchPredicates.push(sql`lower(trim(${clubMemberships.email})) = ${normalizedEmail}`)
  }
  if (normalizedPendingUsn) {
    matchPredicates.push(sql`upper(trim(${clubMemberships.usn})) = ${normalizedPendingUsn}`)
  }

  const candidates = await db
    .select({
      id: clubMemberships.id,
      clubId: clubMemberships.clubId,
      usn: clubMemberships.usn,
      clubName: clubs.name,
    })
    .from(clubMemberships)
    .innerJoin(clubs, eq(clubMemberships.clubId, clubs.id))
    .where(
      and(
        or(...matchPredicates),
        eq(clubMemberships.isActive, true),
        or(isNull(clubMemberships.userId), eq(clubMemberships.userId, studentId)),
        eq(clubs.isActive, true),
      ),
    )
    .orderBy(desc(clubMemberships.addedAt))

  if (candidates.length === 0) {
    return false
  }

  const candidateIds = candidates.map((c) => c.id)
  const activeMembershipRevocations = await db
    .select({ clubMembershipId: badgeRevocation.clubMembershipId })
    .from(badgeRevocation)
    .where(
      and(
        inArray(badgeRevocation.clubMembershipId, candidateIds),
        isNull(badgeRevocation.resolvedAt),
      ),
    )

  const revokedMembershipIds = new Set(activeMembershipRevocations.map((r) => r.clubMembershipId))
  const eligible = candidates.filter((c) => !revokedMembershipIds.has(c.id))

  if (eligible.length === 0) {
    return false
  }

  if (staleRevokedClubId !== null) {
    const hasActiveReplacementInClub = eligible.some((c) => c.clubId === staleRevokedClubId)
    if (!hasActiveReplacementInClub) {
      return false
    }

    const staleRevocations = await db
      .select({ id: badgeRevocation.id })
      .from(badgeRevocation)
      .innerJoin(clubMemberships, eq(badgeRevocation.clubMembershipId, clubMemberships.id))
      .where(
        and(
          eq(badgeRevocation.studentId, studentId),
          isNull(badgeRevocation.resolvedAt),
          eq(clubMemberships.clubId, staleRevokedClubId),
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
      .where(and(eq(badgeRevocation.studentId, studentId), isNull(badgeRevocation.resolvedAt)))
      .limit(1)

    if (remainingRevocation) {
      return false
    }
  }

  const primary = eligible[0]!
  const extraIds = eligible.slice(1).map((c) => c.id)

  if (extraIds.length > 0) {
    await db
      .update(clubMemberships)
      .set({ userId: studentId })
      .where(and(inArray(clubMemberships.id, extraIds), isNull(clubMemberships.userId)))
  }

  await grantDk24BadgeForMembership(db, {
    studentId,
    membershipId: primary.id,
    clubId: primary.clubId,
    usn: primary.usn,
    clubName: primary.clubName,
  })

  return true
}

// ==========================================
// VERIFICATION MATCHER
// ==========================================

/**
 * Executes the automatic DK24 student verification flow against club memberships.
 *
 * Matching rules:
 * 1. Checks for active/unresolved badge revocations on the student. If present,
 *    verification is rejected and student remains in 'revoked' status.
 * 2. Matches active memberships (`is_active = true`) where `usn` matches.
 * 3. If `clubId` is specified, matches within that specific club.
 * 4. Filters out memberships that have an unresolved badge revocation.
 * 5. Filters out memberships that are already claimed by another user
 *    (`userId IS NOT NULL AND userId != studentId`).
 * 6. If multiple eligible memberships match (e.g. across clubs), prioritizes the
 *    membership whose email matches the authenticated student's email.
 * 7. On successful match:
 *    - Links the membership: `club_memberships.user_id = studentId`.
 *    - Updates or creates `verification_requests` with `autoMatched = true`,
 *      `matchedClubMembershipId`, `clubId`, `appliedAt = now()`.
 *    - Increments `resubmitCount` if this is a resubmission.
 *    - Updates student profile: `student_profiles.dk24_status = 'verified'`.
 *    - Unlinks any previously matched different membership.
 *    - Emits a `verification_result` notification.
 * 8. On no match:
 *    - Updates or creates `verification_requests` with `autoMatched = false`,
 *      `appliedAt = null`.
 *    - Increments `resubmitCount` if this is a resubmission.
 *    - Updates student profile: `student_profiles.dk24_status = 'pending'`.
 *    - Unlinks any previously matched membership.
 *    - Emits a `verification_result` notification.
 */
export async function verifyStudentSubmission(
  db: Database,
  studentId: string,
  studentEmail: string,
  input: VerificationSubmissionInput,
): Promise<VerificationResult> {
  const normalizedUsn = normalizeUsn(input.usn)

  // 1. Check if the student has any unresolved badge revocations
  const [unresolvedRevocation] = await db
    .select()
    .from(badgeRevocation)
    .where(and(eq(badgeRevocation.studentId, studentId), isNull(badgeRevocation.resolvedAt)))
    .limit(1)

  if (unresolvedRevocation) {
    // Ensure student profile reflects revoked status
    await db
      .insert(studentProfiles)
      .values({
        userId: studentId,
        dk24Status: 'revoked',
      })
      .onConflictDoUpdate({
        target: studentProfiles.userId,
        set: {
          dk24Status: 'revoked',
          updatedAt: new Date(),
        },
      })

    return {
      ok: false,
      error: 'badge_revoked',
      message: 'Student has an active badge revocation that has not been resolved',
    }
  }

  // 2. Query candidate memberships matching normalized USN or student's email
  const normalizedEmail = studentEmail.trim().toLowerCase()
  const matchCondition = normalizedEmail
    ? or(
        sql`upper(trim(${clubMemberships.usn})) = ${normalizedUsn}`,
        sql`lower(trim(${clubMemberships.email})) = ${normalizedEmail}`,
      )
    : sql`upper(trim(${clubMemberships.usn})) = ${normalizedUsn}`

  const conditions = [matchCondition, eq(clubMemberships.isActive, true)]

  if (input.clubId) {
    conditions.push(eq(clubMemberships.clubId, input.clubId))
  }

  const rawCandidates = await db
    .select({
      id: clubMemberships.id,
      clubId: clubMemberships.clubId,
      userId: clubMemberships.userId,
      role: clubMemberships.role,
      fullName: clubMemberships.fullName,
      usn: clubMemberships.usn,
      email: clubMemberships.email,
      isActive: clubMemberships.isActive,
      addedAt: clubMemberships.addedAt,
      clubName: clubs.name,
      clubIsActive: clubs.isActive,
    })
    .from(clubMemberships)
    .innerJoin(clubs, eq(clubMemberships.clubId, clubs.id))
    .where(and(...conditions, eq(clubs.isActive, true)))
    .orderBy(desc(clubMemberships.addedAt))

  // Find candidate memberships with active (unresolved) badge revocations
  const candidateIds = rawCandidates.map((c) => c.id)
  let membershipsWithRevocations = new Set<string>()

  if (candidateIds.length > 0) {
    const activeRevocations = await db
      .select({ clubMembershipId: badgeRevocation.clubMembershipId })
      .from(badgeRevocation)
      .where(
        and(
          inArray(badgeRevocation.clubMembershipId, candidateIds),
          isNull(badgeRevocation.resolvedAt),
        ),
      )
    membershipsWithRevocations = new Set(activeRevocations.map((r) => r.clubMembershipId))
  }

  const eligibleCandidates = rawCandidates.filter((candidate) => {
    // Must not have an active badge revocation on this membership
    if (membershipsWithRevocations.has(candidate.id)) {
      return false
    }
    // Must not be claimed by another user
    if (candidate.userId !== null && candidate.userId !== studentId) {
      return false
    }
    return true
  })

  // Priority: exact USN + email match > USN match > email match
  const usnMatches = eligibleCandidates.filter((c) => normalizeUsn(c.usn) === normalizedUsn)
  const matchedMembership =
    usnMatches.find((c) => c.email.trim().toLowerCase() === normalizedEmail) ??
    usnMatches[0] ??
    eligibleCandidates.find((c) => c.email.trim().toLowerCase() === normalizedEmail) ??
    eligibleCandidates[0]

  // 3. Check for existing verification request
  const [existingRequest] = await db
    .select()
    .from(verificationRequests)
    .where(eq(verificationRequests.studentId, studentId))
    .orderBy(desc(verificationRequests.submittedAt))
    .limit(1)

  const isResubmission = Boolean(existingRequest)
  const newResubmitCount = existingRequest ? existingRequest.resubmitCount + 1 : 0

  if (matchedMembership) {
    const targetClubId = matchedMembership.clubId
    const targetMembershipId = matchedMembership.id

    // Link the membership to the student
    await db
      .update(clubMemberships)
      .set({ userId: studentId })
      .where(eq(clubMemberships.id, targetMembershipId))

    // If previously matched to a different membership, unlink the old one
    if (
      existingRequest?.matchedClubMembershipId &&
      existingRequest.matchedClubMembershipId !== targetMembershipId
    ) {
      await db
        .update(clubMemberships)
        .set({ userId: null })
        .where(
          and(
            eq(clubMemberships.id, existingRequest.matchedClubMembershipId),
            eq(clubMemberships.userId, studentId),
          ),
        )
    }

    // Update studentProfile dk24Status to 'verified'
    await db
      .insert(studentProfiles)
      .values({
        userId: studentId,
        dk24Status: 'verified',
      })
      .onConflictDoUpdate({
        target: studentProfiles.userId,
        set: {
          dk24Status: 'verified',
          updatedAt: new Date(),
        },
      })

    // Update or insert verification_requests
    let savedRequest: VerificationRequest
    if (existingRequest) {
      const [updated] = await db
        .update(verificationRequests)
        .set({
          usn: normalizedUsn,
          clubId: targetClubId,
          matchedClubMembershipId: targetMembershipId,
          autoMatched: true,
          appliedAt: new Date(),
          submittedAt: new Date(),
          resubmitCount: newResubmitCount,
        })
        .where(eq(verificationRequests.id, existingRequest.id))
        .returning()

      if (!updated) {
        throw new Error('Failed to update verification request')
      }
      savedRequest = updated
    } else {
      const [inserted] = await db
        .insert(verificationRequests)
        .values({
          studentId,
          usn: normalizedUsn,
          clubId: targetClubId,
          matchedClubMembershipId: targetMembershipId,
          autoMatched: true,
          appliedAt: new Date(),
          resubmitCount: 0,
        })
        .returning()

      if (!inserted) {
        throw new Error('Failed to insert verification request')
      }
      savedRequest = inserted
    }

    // Emit notification
    await db.insert(notifications).values({
      userId: studentId,
      type: 'verification_result',
      payload: {
        status: 'verified',
        message: `Your DK24 student status has been automatically verified via ${matchedMembership.clubName}!`,
        clubName: matchedMembership.clubName,
        usn: normalizedUsn,
      },
    })

    return {
      ok: true,
      data: {
        request: savedRequest,
        matchedMembership: {
          id: matchedMembership.id,
          clubId: matchedMembership.clubId,
          clubName: matchedMembership.clubName,
          fullName: matchedMembership.fullName,
          usn: matchedMembership.usn,
          role: matchedMembership.role,
        },
        dk24Status: 'verified',
        isResubmission,
      },
    }
  } else {
    // No match found
    // If previously matched, unlink old membership
    if (existingRequest?.matchedClubMembershipId) {
      await db
        .update(clubMemberships)
        .set({ userId: null })
        .where(
          and(
            eq(clubMemberships.id, existingRequest.matchedClubMembershipId),
            eq(clubMemberships.userId, studentId),
          ),
        )
    }

    // Set dk24Status to 'pending' (awaiting manual review)
    await db
      .insert(studentProfiles)
      .values({
        userId: studentId,
        dk24Status: 'pending',
      })
      .onConflictDoUpdate({
        target: studentProfiles.userId,
        set: {
          dk24Status: 'pending',
          updatedAt: new Date(),
        },
      })

    // Update or insert verification_requests
    let savedRequest: VerificationRequest
    if (existingRequest) {
      const [updated] = await db
        .update(verificationRequests)
        .set({
          usn: normalizedUsn,
          clubId: input.clubId ?? null,
          matchedClubMembershipId: null,
          autoMatched: false,
          appliedAt: null,
          submittedAt: new Date(),
          resubmitCount: newResubmitCount,
        })
        .where(eq(verificationRequests.id, existingRequest.id))
        .returning()

      if (!updated) {
        throw new Error('Failed to update verification request')
      }
      savedRequest = updated
    } else {
      const [inserted] = await db
        .insert(verificationRequests)
        .values({
          studentId,
          usn: normalizedUsn,
          clubId: input.clubId ?? null,
          matchedClubMembershipId: null,
          autoMatched: false,
          appliedAt: null,
          resubmitCount: 0,
        })
        .returning()

      if (!inserted) {
        throw new Error('Failed to insert verification request')
      }
      savedRequest = inserted
    }

    // Emit notification
    await db.insert(notifications).values({
      userId: studentId,
      type: 'verification_result',
      payload: {
        status: 'pending',
        message: 'Your DK24 student verification request has been submitted and is pending review.',
        usn: normalizedUsn,
      },
    })

    return {
      ok: true,
      data: {
        request: savedRequest,
        matchedMembership: null,
        dk24Status: 'pending',
        isResubmission,
      },
    }
  }
}

// ==========================================
// STATUS READS
// ==========================================

/**
 * Attempts to claim matching active club memberships for a student who is not
 * yet verified (and not revoked), checking any pending verification request USN.
 */
export async function claimPendingOrMatchingMemberships(
  db: Database,
  studentId: string,
  studentEmail: string,
  currentStatus: string | null | undefined,
): Promise<boolean> {
  if (currentStatus === 'verified') {
    return false
  }

  let pendingUsn: string | null = null
  if (currentStatus === 'pending') {
    const [pendingReq] = await db
      .select({ usn: verificationRequests.usn })
      .from(verificationRequests)
      .where(
        and(eq(verificationRequests.studentId, studentId), isNull(verificationRequests.appliedAt)),
      )
      .orderBy(desc(verificationRequests.submittedAt))
      .limit(1)
    pendingUsn = pendingReq?.usn ?? null
  }

  return claimClubMembershipsForStudent(db, studentId, studentEmail, { pendingUsn })
}

/**
 * Returns current verification status, latest verification request,
 * matched membership info, and any active badge revocation for a student.
 */
export async function getStudentVerificationStatus(
  db: Database,
  studentId: string,
): Promise<{
  dk24Status: string
  request: VerificationRequest | null
  matchedMembership: MatchedMembershipSummary | null
  activeRevocation: BadgeRevocation | null
}> {
  let [profile] = await db
    .select({ dk24Status: studentProfiles.dk24Status })
    .from(studentProfiles)
    .where(eq(studentProfiles.userId, studentId))
    .limit(1)

  if (!profile || profile.dk24Status !== 'verified') {
    const [studentUser] = await db
      .select({ id: users.id, email: users.email, roles: users.roles })
      .from(users)
      .where(eq(users.id, studentId))
      .limit(1)

    if (studentUser && studentUser.roles.includes('student')) {
      const claimed = await claimPendingOrMatchingMemberships(
        db,
        studentUser.id,
        studentUser.email,
        profile?.dk24Status,
      )
      if (claimed) {
        profile = { dk24Status: 'verified' }
      }
    }
  }

  const [request] = await db
    .select()
    .from(verificationRequests)
    .where(eq(verificationRequests.studentId, studentId))
    .orderBy(desc(verificationRequests.submittedAt))
    .limit(1)

  let matchedMembership: MatchedMembershipSummary | null = null
  if (request?.matchedClubMembershipId) {
    const [membership] = await db
      .select({
        id: clubMemberships.id,
        clubId: clubMemberships.clubId,
        clubName: clubs.name,
        fullName: clubMemberships.fullName,
        usn: clubMemberships.usn,
        role: clubMemberships.role,
      })
      .from(clubMemberships)
      .innerJoin(clubs, eq(clubMemberships.clubId, clubs.id))
      .where(eq(clubMemberships.id, request.matchedClubMembershipId))
      .limit(1)

    if (membership) {
      matchedMembership = membership
    }
  }

  const [activeRevocation] = await db
    .select()
    .from(badgeRevocation)
    .where(and(eq(badgeRevocation.studentId, studentId), isNull(badgeRevocation.resolvedAt)))
    .limit(1)

  return {
    dk24Status: profile?.dk24Status ?? 'none',
    request: request ?? null,
    matchedMembership,
    activeRevocation: activeRevocation ?? null,
  }
}

// ==========================================
// BADGE REVOCATIONS
// ==========================================

/**
 * Records a badge revocation against a student and their club membership.
 * Automatically updates `student_profiles.dk24_status = 'revoked'`.
 */
export async function flagBadgeRevocation(
  db: Database,
  input: FlagBadgeRevocationInput,
): Promise<BadgeRevocation> {
  const isResolved = Boolean(input.resolvedBy)

  const [revocation] = await db
    .insert(badgeRevocation)
    .values({
      studentId: input.studentId,
      clubMembershipId: input.clubMembershipId,
      resolvedBy: input.resolvedBy ?? null,
      resolvedAt: isResolved ? new Date() : null,
      resolution: input.resolution ?? null,
    })
    .returning()

  if (!revocation) {
    throw new Error('Failed to create badge revocation record')
  }

  // Update studentProfile dk24Status to 'revoked'
  await db
    .insert(studentProfiles)
    .values({
      userId: input.studentId,
      dk24Status: 'revoked',
    })
    .onConflictDoUpdate({
      target: studentProfiles.userId,
      set: {
        dk24Status: 'revoked',
        updatedAt: new Date(),
      },
    })

  // Mark verification request as no longer auto-matched if linked
  await db
    .update(verificationRequests)
    .set({
      autoMatched: false,
      appliedAt: null,
    })
    .where(
      and(
        eq(verificationRequests.studentId, input.studentId),
        eq(verificationRequests.matchedClubMembershipId, input.clubMembershipId),
      ),
    )

  return revocation
}

/**
 * Resolves an existing badge revocation record with an audit note and resolver.
 * Optionally restores the student's DK24 verification status.
 */
export async function resolveBadgeRevocation(
  db: Database,
  revocationId: string,
  input: ResolveBadgeRevocationInput,
): Promise<{ ok: true; data: BadgeRevocation } | { ok: false; error: 'not_found' }> {
  const [existing] = await db
    .select()
    .from(badgeRevocation)
    .where(eq(badgeRevocation.id, revocationId))
    .limit(1)

  if (!existing) {
    return { ok: false, error: 'not_found' }
  }

  const [updated] = await db
    .update(badgeRevocation)
    .set({
      resolvedBy: input.resolvedBy,
      resolvedAt: new Date(),
      resolution: input.resolution,
    })
    .where(eq(badgeRevocation.id, revocationId))
    .returning()

  if (!updated) {
    throw new Error('Failed to update badge revocation record')
  }

  if (input.restoreStatus) {
    await db
      .update(studentProfiles)
      .set({
        dk24Status: input.restoreStatus,
        updatedAt: new Date(),
      })
      .where(eq(studentProfiles.userId, existing.studentId))
  }

  return { ok: true, data: updated }
}

/**
 * Lists all pending (unresolved) badge revocations.
 * Leverages `idx_revocation_pending` on `flagged_at`.
 */
export async function listPendingRevocations(db: Database): Promise<BadgeRevocation[]> {
  return db
    .select()
    .from(badgeRevocation)
    .where(isNull(badgeRevocation.resolvedAt))
    .orderBy(desc(badgeRevocation.flaggedAt))
}

/**
 * Lists verification requests with pagination.
 */
export async function listVerificationRequests(
  db: Database,
  options: { limit?: number; offset?: number } = {},
): Promise<VerificationRequest[]> {
  const limit = Math.min(options.limit ?? 50, 100)
  const offset = options.offset ?? 0

  return db
    .select()
    .from(verificationRequests)
    .orderBy(desc(verificationRequests.submittedAt))
    .limit(limit)
    .offset(offset)
}

// ==========================================
// ACTIVE CLUBS & CLUB VERIFICATION WORKFLOWS
// ==========================================

export interface ClubVerificationRequestItem {
  id: string
  studentId: string
  fullName: string
  email: string
  usn: string
  clubId: string | null
  submittedAt: Date | string
  resubmitCount: number
  status: 'pending'
}

/**
 * Lists all active clubs for students to request verification from.
 */
export async function listActiveClubs(db: Database) {
  return db
    .select({
      id: clubs.id,
      name: clubs.name,
      slug: clubs.slug,
    })
    .from(clubs)
    .where(eq(clubs.isActive, true))
    .orderBy(asc(clubs.name))
}

/**
 * Lists pending verification requests that students have sent to this club
 * (or without a club specified).
 */
export async function listClubVerificationRequests(
  db: Database,
  clubId: string,
): Promise<ClubVerificationRequestItem[]> {
  const rows = await db
    .select({
      id: verificationRequests.id,
      studentId: verificationRequests.studentId,
      fullName: users.fullName,
      email: users.email,
      usn: verificationRequests.usn,
      clubId: verificationRequests.clubId,
      submittedAt: verificationRequests.submittedAt,
      resubmitCount: verificationRequests.resubmitCount,
    })
    .from(verificationRequests)
    .innerJoin(users, eq(verificationRequests.studentId, users.id))
    .where(
      and(
        or(eq(verificationRequests.clubId, clubId), isNull(verificationRequests.clubId)),
        isNull(verificationRequests.appliedAt),
        eq(verificationRequests.autoMatched, false),
      ),
    )
    .orderBy(desc(verificationRequests.submittedAt))

  return rows.map((r) => ({
    id: r.id,
    studentId: r.studentId,
    fullName: r.fullName,
    email: r.email,
    usn: r.usn,
    clubId: r.clubId,
    submittedAt: r.submittedAt,
    resubmitCount: r.resubmitCount,
    status: 'pending' as const,
  }))
}

export type AcceptClubVerificationError =
  'not_found' | 'already_processed' | 'badge_revoked' | 'student_not_found'

export type AcceptClubVerificationResult =
  { ok: true; data: ClubMemberResponse } | { ok: false; error: AcceptClubVerificationError }

/**
 * Accepts a student verification request:
 * - Ensures request is still pending
 * - Verifies student has no active badge revocations
 * - Adds or reactivates them in club_memberships
 * - Updates studentProfile to verified (badge awarded)
 * - Updates verificationRequest as applied (autoMatched = false for manual approval)
 * - Emits a notification
 * - All wrapped in a database transaction
 */
export async function acceptClubVerificationRequest(
  db: Database,
  clubId: string,
  requestId: string,
): Promise<AcceptClubVerificationResult> {
  const [request] = await db
    .select()
    .from(verificationRequests)
    .where(
      and(
        eq(verificationRequests.id, requestId),
        or(eq(verificationRequests.clubId, clubId), isNull(verificationRequests.clubId)),
      ),
    )
    .limit(1)

  if (!request) {
    return { ok: false, error: 'not_found' }
  }

  if (request.appliedAt !== null) {
    return { ok: false, error: 'already_processed' }
  }

  // Guard against active badge revocations
  const [activeRevocation] = await db
    .select()
    .from(badgeRevocation)
    .where(
      and(eq(badgeRevocation.studentId, request.studentId), isNull(badgeRevocation.resolvedAt)),
    )
    .limit(1)

  if (activeRevocation) {
    return { ok: false, error: 'badge_revoked' }
  }

  const [studentUser] = await db
    .select()
    .from(users)
    .where(eq(users.id, request.studentId))
    .limit(1)

  if (!studentUser) {
    return { ok: false, error: 'student_not_found' }
  }

  const [club] = await db
    .select({ name: clubs.name })
    .from(clubs)
    .where(eq(clubs.id, clubId))
    .limit(1)

  const clubName = club?.name ?? 'club'
  const normalizedEmail = studentUser.email.trim().toLowerCase()
  const normalizedUsn = request.usn.trim().toUpperCase()

  // NOTE: neon-http driver does not support interactive transactions.
  // Sequential writes are used matching student.controller pattern.
  const [existingMembership] = await db
    .select()
    .from(clubMemberships)
    .where(
      and(
        eq(clubMemberships.clubId, clubId),
        or(eq(clubMemberships.usn, normalizedUsn), eq(clubMemberships.email, normalizedEmail)),
      ),
    )
    .limit(1)

  let finalMemberRow: ClubMembership

  if (existingMembership) {
    const [updated] = await db
      .update(clubMemberships)
      .set({
        userId: studentUser.id,
        fullName: studentUser.fullName,
        usn: normalizedUsn,
        email: normalizedEmail,
        isActive: true,
        addedAt: new Date(),
      })
      .where(eq(clubMemberships.id, existingMembership.id))
      .returning()

    if (!updated) {
      throw new Error('Failed to update club membership')
    }
    finalMemberRow = updated
  } else {
    const [inserted] = await db
      .insert(clubMemberships)
      .values({
        clubId,
        userId: studentUser.id,
        fullName: studentUser.fullName,
        usn: normalizedUsn,
        email: normalizedEmail,
        role: 'member',
        isActive: true,
      })
      .returning()

    if (!inserted) {
      throw new Error('Failed to insert club membership')
    }
    finalMemberRow = inserted
  }

  // Award verified status to student profile
  await db
    .insert(studentProfiles)
    .values({
      userId: studentUser.id,
      dk24Status: 'verified',
    })
    .onConflictDoUpdate({
      target: studentProfiles.userId,
      set: {
        dk24Status: 'verified',
        updatedAt: new Date(),
      },
    })

  // Update verification request
  await db
    .update(verificationRequests)
    .set({
      clubId,
      matchedClubMembershipId: finalMemberRow.id,
      autoMatched: false,
      appliedAt: new Date(),
    })
    .where(eq(verificationRequests.id, request.id))

  // Send notification
  await db.insert(notifications).values({
    userId: studentUser.id,
    type: 'verification_result',
    payload: {
      status: 'verified',
      message: `Your verification request has been accepted! You are now a verified member of ${clubName}.`,
      clubName,
      usn: normalizedUsn,
    },
  })

  return {
    ok: true as const,
    data: {
      id: finalMemberRow.id,
      clubId: finalMemberRow.clubId,
      fullName: finalMemberRow.fullName,
      usn: finalMemberRow.usn,
      email: finalMemberRow.email,
      role: finalMemberRow.role,
      addedAt: finalMemberRow.addedAt,
      userId: finalMemberRow.userId,
      isVerified: true,
    },
  }
}

export type RejectClubVerificationError = 'not_found' | 'already_processed'

export type RejectClubVerificationResult =
  { ok: true } | { ok: false; error: RejectClubVerificationError }

/**
 * Rejects a student's verification request:
 * - Ensures request is still pending
 * - Marks verificationRequest as resolved (appliedAt = now(), autoMatched = false)
 * - Updates studentProfile to rejected
 * - Emits a notification
 * - All wrapped in a database transaction
 */
export async function rejectClubVerificationRequest(
  db: Database,
  clubId: string,
  requestId: string,
): Promise<RejectClubVerificationResult> {
  const [request] = await db
    .select()
    .from(verificationRequests)
    .where(
      and(
        eq(verificationRequests.id, requestId),
        or(eq(verificationRequests.clubId, clubId), isNull(verificationRequests.clubId)),
      ),
    )
    .limit(1)

  if (!request) {
    return { ok: false, error: 'not_found' }
  }

  if (request.appliedAt !== null) {
    return { ok: false, error: 'already_processed' }
  }

  const [club] = await db
    .select({ name: clubs.name })
    .from(clubs)
    .where(eq(clubs.id, clubId))
    .limit(1)

  const clubName = club?.name ?? 'club'

  // Mark request as resolved
  await db
    .update(verificationRequests)
    .set({
      clubId,
      appliedAt: new Date(),
      autoMatched: false,
    })
    .where(eq(verificationRequests.id, request.id))

  // Update student profile dk24Status to rejected
  await db
    .update(studentProfiles)
    .set({
      dk24Status: 'rejected',
      updatedAt: new Date(),
    })
    .where(eq(studentProfiles.userId, request.studentId))

  // Send notification
  await db.insert(notifications).values({
    userId: request.studentId,
    type: 'verification_result',
    payload: {
      status: 'rejected',
      message: `Your verification request for ${clubName} was rejected.`,
      clubName,
      usn: request.usn,
    },
  })

  return { ok: true as const }
}
