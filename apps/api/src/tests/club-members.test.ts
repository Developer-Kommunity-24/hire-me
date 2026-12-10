import { describe, expect, it, vi } from 'vitest'
import type { Database } from '@repo/db'
import { app } from '../app.js'
import {
  addClubMember,
  deleteClubMember,
  editClubMember,
  listClubMembers,
  normalizeMemberInput,
} from '../controllers/club-members.controller.js'

// ==========================================
// TEST CONFIG
// ==========================================

// Hono's `env()` reads process.env outside workerd, so bindings are set here
// rather than passed to `app.request`.
process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test'
process.env.NEON_AUTH_BASE_URL = 'https://auth.example.test'
process.env.WEB_ORIGIN = 'http://localhost:3000'

describe('Club Members API', () => {
  it('401s on GET /api/clubs/members without token', async () => {
    const res = await app.request('/api/clubs/members')
    expect(res.status).toBe(401)
  })

  it('401s on POST /api/clubs/members without token', async () => {
    const res = await app.request('/api/clubs/members', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ fullName: 'Test', usn: '1DK24CS001', email: 'test@college.edu' }),
    })
    expect(res.status).toBe(401)
  })

  it('401s on PATCH /api/clubs/members/:id without token', async () => {
    const res = await app.request('/api/clubs/members/00000000-0000-0000-0000-000000000001', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ fullName: 'Updated' }),
    })
    expect(res.status).toBe(401)
  })

  it('401s on DELETE /api/clubs/members/:id without token', async () => {
    const res = await app.request('/api/clubs/members/00000000-0000-0000-0000-000000000001', {
      method: 'DELETE',
    })
    expect(res.status).toBe(401)
  })

  it('401s on GET /api/clubs/members/requests without token', async () => {
    const res = await app.request('/api/clubs/members/requests')
    expect(res.status).toBe(401)
  })

  it('401s on POST /api/clubs/members/requests/:id/accept without token', async () => {
    const res = await app.request(
      '/api/clubs/members/requests/00000000-0000-0000-0000-000000000001/accept',
      {
        method: 'POST',
      },
    )
    expect(res.status).toBe(401)
  })

  it('401s on POST /api/clubs/members/requests/:id/reject without token', async () => {
    const res = await app.request(
      '/api/clubs/members/requests/00000000-0000-0000-0000-000000000001/reject',
      {
        method: 'POST',
      },
    )
    expect(res.status).toBe(401)
  })

  it('normalizes member data before persistence', () => {
    expect(
      normalizeMemberInput({
        fullName: '  Alice Smith  ',
        usn: '1dk24cs001',
        email: 'ALICE@College.edu ',
      }),
    ).toEqual({
      fullName: 'Alice Smith',
      usn: '1DK24CS001',
      email: 'alice@college.edu',
    })
  })
})

describe('addClubMember - DK24 Badge Awarding', () => {
  const clubId = '22222222-2222-4222-8222-222222222222'
  const membershipId = '33333333-3333-4333-8333-333333333333'
  const studentId = '11111111-1111-4111-8111-111111111111'

  function makeInsertedMember(overrides: Record<string, unknown> = {}) {
    return {
      id: membershipId,
      clubId,
      userId: null,
      role: 'member',
      fullName: 'Alice Smith',
      usn: '1DK24CS001',
      email: 'alice@college.edu',
      isActive: true,
      addedAt: new Date('2026-04-01T00:00:00Z'),
      ...overrides,
    }
  }

  it('immediately links an existing student matched by email and grants DK24 badge', async () => {
    const insertedMember = makeInsertedMember()
    const insertedValuesCalls: unknown[] = []
    const onConflictCalls: unknown[] = []
    const updateSetCalls: unknown[] = []

    let selectCount = 0
    const mockDb = {
      select: vi.fn().mockImplementation(() => ({
        from: vi.fn().mockImplementation(() => {
          selectCount++
          if (selectCount === 1) {
            // users lookup by email
            return {
              where: vi.fn().mockReturnValue({
                limit: vi.fn().mockResolvedValue([{ id: studentId, roles: ['student'] }]),
              }),
            }
          }
          if (selectCount === 2) {
            // badgeRevocation check
            return {
              where: vi.fn().mockReturnValue({
                limit: vi.fn().mockResolvedValue([]),
              }),
            }
          }
          if (selectCount === 3) {
            // existing verificationRequests inside grantDk24BadgeForMembership
            return {
              where: vi.fn().mockReturnValue({
                orderBy: vi.fn().mockReturnValue({
                  limit: vi.fn().mockResolvedValue([]),
                }),
              }),
            }
          }
          // clubs name lookup inside grantDk24BadgeForMembership
          return {
            where: vi.fn().mockReturnValue({
              limit: vi.fn().mockResolvedValue([{ name: 'ACM Club' }]),
            }),
          }
        }),
      })),
      insert: vi.fn().mockImplementation(() => ({
        values: vi.fn().mockImplementation((val: unknown) => {
          insertedValuesCalls.push(val)
          return {
            returning: vi.fn().mockResolvedValue([insertedMember]),
            onConflictDoUpdate: vi.fn().mockImplementation((arg: unknown) => {
              onConflictCalls.push(arg)
              return Promise.resolve([])
            }),
          }
        }),
      })),
      update: vi.fn().mockImplementation(() => ({
        set: vi.fn().mockImplementation((val: unknown) => {
          updateSetCalls.push(val)
          return {
            where: vi.fn().mockResolvedValue([]),
          }
        }),
      })),
    } as unknown as Database

    const result = await addClubMember(mockDb, clubId, {
      fullName: 'Alice Smith',
      usn: '1dk24cs001',
      email: 'ALICE@college.edu',
    })

    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.data.userId).toBe(studentId)
      expect(result.data.isVerified).toBe(true)
    }
    expect(updateSetCalls).toContainEqual({ userId: studentId })
    expect(insertedValuesCalls).toContainEqual({
      userId: studentId,
      dk24Status: 'verified',
    })
    expect(onConflictCalls).toHaveLength(1)
    expect(insertedValuesCalls).toContainEqual(
      expect.objectContaining({
        studentId,
        usn: '1DK24CS001',
        clubId,
        matchedClubMembershipId: membershipId,
        autoMatched: true,
      }),
    )
    expect(insertedValuesCalls).toContainEqual(
      expect.objectContaining({
        userId: studentId,
        type: 'verification_result',
        payload: expect.objectContaining({
          status: 'verified',
          clubName: 'ACM Club',
          usn: '1DK24CS001',
        }),
      }),
    )
  })

  it('links a pending verification request matched by USN and grants DK24 badge', async () => {
    const insertedMember = makeInsertedMember()
    const updateSetCalls: unknown[] = []

    let selectCount = 0
    const mockDb = {
      select: vi.fn().mockImplementation(() => ({
        from: vi.fn().mockImplementation(() => {
          selectCount++
          if (selectCount === 1) {
            // users lookup by email -> not found
            return {
              where: vi.fn().mockReturnValue({
                limit: vi.fn().mockResolvedValue([]),
              }),
            }
          }
          if (selectCount === 2) {
            // pending verificationRequests lookup by USN
            return {
              where: vi.fn().mockReturnValue({
                orderBy: vi.fn().mockReturnValue({
                  limit: vi.fn().mockResolvedValue([{ studentId }]),
                }),
              }),
            }
          }
          if (selectCount === 3) {
            // badgeRevocation check
            return {
              where: vi.fn().mockReturnValue({
                limit: vi.fn().mockResolvedValue([]),
              }),
            }
          }
          if (selectCount === 4) {
            // existing pending verificationRequest inside grantDk24BadgeForMembership
            return {
              where: vi.fn().mockReturnValue({
                orderBy: vi.fn().mockReturnValue({
                  limit: vi.fn().mockResolvedValue([
                    {
                      id: 'req-1',
                      appliedAt: null,
                      matchedClubMembershipId: null,
                    },
                  ]),
                }),
              }),
            }
          }
          // clubs name lookup
          return {
            where: vi.fn().mockReturnValue({
              limit: vi.fn().mockResolvedValue([{ name: 'ACM Club' }]),
            }),
          }
        }),
      })),
      insert: vi.fn().mockImplementation(() => ({
        values: vi.fn().mockReturnValue({
          returning: vi.fn().mockResolvedValue([insertedMember]),
          onConflictDoUpdate: vi.fn().mockResolvedValue([]),
        }),
      })),
      update: vi.fn().mockImplementation(() => ({
        set: vi.fn().mockImplementation((val: unknown) => {
          updateSetCalls.push(val)
          return {
            where: vi.fn().mockResolvedValue([]),
          }
        }),
      })),
    } as unknown as Database

    const result = await addClubMember(mockDb, clubId, {
      fullName: 'Alice Smith',
      usn: '1DK24CS001',
      email: 'alice@college.edu',
    })

    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.data.userId).toBe(studentId)
      expect(result.data.isVerified).toBe(true)
    }
    expect(updateSetCalls).toContainEqual(
      expect.objectContaining({
        clubId,
        matchedClubMembershipId: membershipId,
        autoMatched: true,
      }),
    )
  })

  it('does not grant DK24 badge when the student has an unresolved badge revocation', async () => {
    const insertedMember = makeInsertedMember()
    const updateSpy = vi.fn()

    let selectCount = 0
    const mockDb = {
      select: vi.fn().mockImplementation(() => ({
        from: vi.fn().mockImplementation(() => {
          selectCount++
          if (selectCount === 1) {
            return {
              where: vi.fn().mockReturnValue({
                limit: vi.fn().mockResolvedValue([{ id: studentId, roles: ['student'] }]),
              }),
            }
          }
          return {
            where: vi.fn().mockReturnValue({
              limit: vi.fn().mockResolvedValue([{ id: 'rev-1' }]),
            }),
          }
        }),
      })),
      insert: vi.fn().mockReturnValue({
        values: vi.fn().mockReturnValue({
          returning: vi.fn().mockResolvedValue([insertedMember]),
        }),
      }),
      update: updateSpy,
    } as unknown as Database

    const result = await addClubMember(mockDb, clubId, {
      fullName: 'Alice Smith',
      usn: '1DK24CS001',
      email: 'alice@college.edu',
    })

    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.data.userId).toBeNull()
      expect(result.data.isVerified).toBe(false)
    }
    expect(updateSpy).not.toHaveBeenCalled()
  })

  it('marks pre-registered members as isVerified true with userId null when student has not signed up yet', async () => {
    const insertedMember = makeInsertedMember()
    const updateSpy = vi.fn()

    let selectCount = 0
    const mockDb = {
      select: vi.fn().mockImplementation(() => ({
        from: vi.fn().mockImplementation(() => {
          selectCount++
          if (selectCount === 1) {
            return {
              where: vi.fn().mockReturnValue({
                limit: vi.fn().mockResolvedValue([]),
              }),
            }
          }
          return {
            where: vi.fn().mockReturnValue({
              orderBy: vi.fn().mockReturnValue({
                limit: vi.fn().mockResolvedValue([]),
              }),
            }),
          }
        }),
      })),
      insert: vi.fn().mockReturnValue({
        values: vi.fn().mockReturnValue({
          returning: vi.fn().mockResolvedValue([insertedMember]),
        }),
      }),
      update: updateSpy,
    } as unknown as Database

    const result = await addClubMember(mockDb, clubId, {
      fullName: 'Alice Smith',
      usn: '1DK24CS001',
      email: 'alice@college.edu',
    })

    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.data.userId).toBeNull()
      expect(result.data.isVerified).toBe(true)
    }
    expect(updateSpy).not.toHaveBeenCalled()
  })
})

describe('listClubMembers - DK24 Badge Status', () => {
  const clubId = '22222222-2222-4222-8222-222222222222'

  it('returns isVerified true for active pre-registered and verified members, and false when revoked', async () => {
    const rows = [
      {
        id: 'm-1',
        clubId,
        fullName: 'Alice Smith',
        usn: '1DK24CS001',
        email: 'alice@college.edu',
        role: 'member',
        addedAt: new Date('2026-04-01T00:00:00Z'),
        userId: null,
        dk24Status: null,
      },
      {
        id: 'm-2',
        clubId,
        fullName: 'Bob Jones',
        usn: '1DK24CS002',
        email: 'bob@college.edu',
        role: 'member',
        addedAt: new Date('2026-04-01T00:00:00Z'),
        userId: 'u-2',
        dk24Status: 'verified',
      },
      {
        id: 'm-3',
        clubId,
        fullName: 'Charlie Brown',
        usn: '1DK24CS003',
        email: 'charlie@college.edu',
        role: 'member',
        addedAt: new Date('2026-04-01T00:00:00Z'),
        userId: 'u-3',
        dk24Status: 'revoked',
      },
      {
        id: 'm-4',
        clubId,
        fullName: 'Dana White',
        usn: '1DK24CS004',
        email: 'dana@college.edu',
        role: 'member',
        addedAt: new Date('2026-04-01T00:00:00Z'),
        userId: null,
        dk24Status: null,
      },
      {
        id: 'm-5',
        clubId,
        fullName: 'Eve Readded',
        usn: '1DK24CS005',
        email: 'eve@college.edu',
        role: 'member',
        addedAt: new Date('2026-04-01T00:00:00Z'),
        userId: null,
        dk24Status: null,
      },
    ]

    let selectCount = 0
    const mockDb = {
      select: vi.fn().mockImplementation(() => ({
        from: vi.fn().mockImplementation(() => {
          selectCount++
          if (selectCount === 1) {
            return {
              leftJoin: vi.fn().mockReturnValue({
                where: vi.fn().mockReturnValue({
                  orderBy: vi.fn().mockResolvedValue(rows),
                }),
              }),
            }
          }
          if (selectCount === 2) {
            return {
              where: vi.fn().mockResolvedValue([{ clubMembershipId: 'm-4' }]),
            }
          }
          return {
            leftJoin: vi.fn().mockReturnValue({
              leftJoin: vi.fn().mockReturnValue({
                where: vi.fn().mockResolvedValue([
                  {
                    email: 'eve@college.edu',
                    dk24Status: 'revoked',
                    revocationId: 'rev-old',
                  },
                ]),
              }),
            }),
          }
        }),
      })),
    } as unknown as Database

    const result = await listClubMembers(mockDb, clubId)

    expect(result.map((m) => ({ id: m.id, isVerified: m.isVerified }))).toEqual([
      { id: 'm-1', isVerified: true },
      { id: 'm-2', isVerified: true },
      { id: 'm-3', isVerified: false },
      { id: 'm-4', isVerified: false },
      { id: 'm-5', isVerified: false },
    ])
  })
})

describe('editClubMember - DK24 Badge Linking', () => {
  const clubId = '22222222-2222-4222-8222-222222222222'
  const membershipId = '33333333-3333-4333-8333-333333333333'
  const studentId = '11111111-1111-4111-8111-111111111111'

  it('links an unlinked member and awards DK24 badge when email is updated to match a student', async () => {
    const updatedMember = {
      id: membershipId,
      clubId,
      userId: null,
      role: 'member',
      fullName: 'Alice Smith',
      usn: '1DK24CS001',
      email: 'alice@college.edu',
      isActive: true,
      addedAt: new Date('2026-04-01T00:00:00Z'),
    }
    const updateSetCalls: unknown[] = []

    let selectCount = 0
    const mockDb = {
      update: vi.fn().mockImplementation(() => ({
        set: vi.fn().mockImplementation((val: unknown) => {
          updateSetCalls.push(val)
          return {
            where: vi.fn().mockReturnValue({
              returning: vi.fn().mockResolvedValue([updatedMember]),
            }),
          }
        }),
      })),
      select: vi.fn().mockImplementation(() => ({
        from: vi.fn().mockImplementation(() => {
          selectCount++
          if (selectCount === 1) {
            return {
              where: vi.fn().mockReturnValue({
                limit: vi.fn().mockResolvedValue([{ id: studentId, roles: ['student'] }]),
              }),
            }
          }
          if (selectCount === 2) {
            return {
              where: vi.fn().mockReturnValue({
                limit: vi.fn().mockResolvedValue([]),
              }),
            }
          }
          if (selectCount === 3) {
            return {
              where: vi.fn().mockReturnValue({
                orderBy: vi.fn().mockReturnValue({
                  limit: vi.fn().mockResolvedValue([]),
                }),
              }),
            }
          }
          return {
            where: vi.fn().mockReturnValue({
              limit: vi.fn().mockResolvedValue([{ name: 'ACM Club' }]),
            }),
          }
        }),
      })),
      insert: vi.fn().mockImplementation(() => ({
        values: vi.fn().mockReturnValue({
          onConflictDoUpdate: vi.fn().mockResolvedValue([]),
        }),
      })),
    } as unknown as Database

    const result = await editClubMember(mockDb, clubId, membershipId, {
      email: 'ALICE@college.edu',
    })

    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.data.userId).toBe(studentId)
      expect(result.data.isVerified).toBe(true)
    }
    expect(updateSetCalls).toContainEqual({ userId: studentId })
  })
})

describe('deleteClubMember & re-add lifecycle', () => {
  const clubId = '22222222-2222-4222-8222-222222222222'
  const membershipId = '33333333-3333-4333-8333-333333333333'
  const studentId = '11111111-1111-4111-8111-111111111111'

  it('deleteClubMember records a resolved audit entry and resets dk24Status to none when no other membership exists', async () => {
    const insertedValuesCalls: unknown[] = []
    const updateSetCalls: unknown[] = []

    let selectCount = 0
    const mockDb = {
      select: vi.fn().mockImplementation(() => ({
        from: vi.fn().mockImplementation(() => {
          selectCount++
          if (selectCount === 1) {
            // existing membership
            return {
              where: vi.fn().mockReturnValue({
                limit: vi.fn().mockResolvedValue([
                  {
                    id: membershipId,
                    clubId,
                    userId: studentId,
                    role: 'member',
                    fullName: 'Alice Smith',
                    usn: '1DK24CS001',
                    email: 'alice@college.edu',
                    isActive: true,
                    addedAt: new Date('2026-04-01T00:00:00Z'),
                  },
                ]),
              }),
            }
          }
          if (selectCount === 2) {
            // studentProfiles lookup
            return {
              where: vi.fn().mockReturnValue({
                limit: vi.fn().mockResolvedValue([{ userId: studentId }]),
              }),
            }
          }
          // other active membership / unresolved revocation checks -> none
          return {
            where: vi.fn().mockReturnValue({
              limit: vi.fn().mockResolvedValue([]),
            }),
          }
        }),
      })),
      insert: vi.fn().mockImplementation(() => ({
        values: vi.fn().mockImplementation((val: unknown) => {
          insertedValuesCalls.push(val)
          return Promise.resolve([])
        }),
      })),
      update: vi.fn().mockImplementation(() => ({
        set: vi.fn().mockImplementation((val: unknown) => {
          updateSetCalls.push(val)
          return {
            where: vi.fn().mockResolvedValue([]),
          }
        }),
      })),
    } as unknown as Database

    const deleted = await deleteClubMember(mockDb, clubId, membershipId)

    expect(deleted).toBe(true)
    expect(updateSetCalls).toContainEqual({ isActive: false })
    expect(insertedValuesCalls).toContainEqual(
      expect.objectContaining({
        studentId,
        clubMembershipId: membershipId,
        resolution: 'Removed from club roster',
        resolvedAt: expect.any(Date),
      }),
    )
    expect(updateSetCalls).toContainEqual(
      expect.objectContaining({
        dk24Status: 'none',
      }),
    )
  })

  it('addClubMember clears stale revocations from deleted memberships in the same club and awards DK24 badge', async () => {
    const newMembershipId = '44444444-4444-4444-8444-444444444444'
    const insertedMember = {
      id: newMembershipId,
      clubId,
      userId: null,
      role: 'member',
      fullName: 'Alice Smith',
      usn: '1DK24CS001',
      email: 'alice@college.edu',
      isActive: true,
      addedAt: new Date('2026-04-02T00:00:00Z'),
    }
    const updateSetCalls: unknown[] = []

    let selectCount = 0
    const mockDb = {
      select: vi.fn().mockImplementation(() => ({
        from: vi.fn().mockImplementation(() => {
          selectCount++
          if (selectCount === 1) {
            // users lookup by email
            return {
              where: vi.fn().mockReturnValue({
                limit: vi.fn().mockResolvedValue([{ id: studentId, roles: ['student'] }]),
              }),
            }
          }
          if (selectCount === 2) {
            // unresolved badgeRevocation check
            return {
              where: vi.fn().mockReturnValue({
                limit: vi
                  .fn()
                  .mockResolvedValue([{ id: 'rev-old', clubMembershipId: membershipId }]),
              }),
            }
          }
          if (selectCount === 3) {
            // revokedMembership lookup -> inactive in same club
            return {
              where: vi.fn().mockReturnValue({
                limit: vi.fn().mockResolvedValue([{ isActive: false, clubId }]),
              }),
            }
          }
          if (selectCount === 4) {
            // staleRevocations innerJoin clubMemberships
            return {
              innerJoin: vi.fn().mockReturnValue({
                where: vi.fn().mockResolvedValue([{ id: 'rev-old' }]),
              }),
            }
          }
          if (selectCount === 5) {
            // remainingRevocation check -> none
            return {
              where: vi.fn().mockReturnValue({
                limit: vi.fn().mockResolvedValue([]),
              }),
            }
          }
          if (selectCount === 6) {
            // existing verificationRequests inside grantDk24BadgeForMembership
            return {
              where: vi.fn().mockReturnValue({
                orderBy: vi.fn().mockReturnValue({
                  limit: vi.fn().mockResolvedValue([]),
                }),
              }),
            }
          }
          // clubs lookup inside grantDk24BadgeForMembership
          return {
            where: vi.fn().mockReturnValue({
              limit: vi.fn().mockResolvedValue([{ name: 'ACM Club' }]),
            }),
          }
        }),
      })),
      insert: vi.fn().mockImplementation(() => ({
        values: vi.fn().mockReturnValue({
          returning: vi.fn().mockResolvedValue([insertedMember]),
          onConflictDoUpdate: vi.fn().mockResolvedValue([]),
        }),
      })),
      update: vi.fn().mockImplementation(() => ({
        set: vi.fn().mockImplementation((val: unknown) => {
          updateSetCalls.push(val)
          return {
            where: vi.fn().mockResolvedValue([]),
          }
        }),
      })),
    } as unknown as Database

    const result = await addClubMember(mockDb, clubId, {
      fullName: 'Alice Smith',
      usn: '1DK24CS001',
      email: 'alice@college.edu',
    })

    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.data.userId).toBe(studentId)
      expect(result.data.isVerified).toBe(true)
    }
    expect(updateSetCalls).toContainEqual(
      expect.objectContaining({
        resolution: 'Cleared on club roster re-addition',
      }),
    )
    expect(updateSetCalls).toContainEqual({ userId: studentId })
  })
})
