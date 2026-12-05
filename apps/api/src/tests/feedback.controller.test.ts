import { describe, expect, it, vi } from 'vitest'
import type { Database } from '@repo/db'
import {
  listFeedbackReports,
  submitFeedback,
  updateFeedbackReport,
} from '../controllers/feedback.controller.js'

describe('Feedback Controller Logic', () => {
  const studentId = '11111111-1111-4111-8111-111111111111'
  const adminId = '22222222-2222-4222-8222-222222222222'
  const reportId = '33333333-3333-4333-8333-333333333333'

  it('links authenticated domain user and attaches role + server receipt timestamp', async () => {
    const insertedRow = {
      id: reportId,
      userId: studentId,
      reporterEmail: 'student@college.edu',
      reporterName: 'Aarav Student',
      reporterRole: 'student',
      category: 'verification_issue',
      severity: 'high',
      subject: 'USN not matching',
      description: 'Submitted 4SO21CS001 but verification remained pending.',
      pageUrl: 'https://hire-me.test/student/profile',
      diagnostics: { pathname: '/student/profile', receivedAt: '2026-12-05T08:00:00.000Z' },
      status: 'open',
      adminNotes: null,
      resolvedBy: null,
      resolvedAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    }

    const insertValues = vi.fn().mockReturnValue({
      returning: vi.fn().mockResolvedValue([insertedRow]),
    })

    const mockDb = {
      select: vi.fn().mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            limit: vi.fn().mockResolvedValue([
              {
                id: studentId,
                email: 'student@college.edu',
                fullName: 'Aarav Student',
                roles: ['student'],
              },
            ]),
          }),
        }),
      }),
      insert: vi.fn().mockReturnValue({ values: insertValues }),
    } as unknown as Database

    const result = await submitFeedback(
      mockDb,
      { id: studentId, email: 'student@college.edu', name: 'Aarav Student' },
      {
        category: 'verification_issue',
        severity: 'high',
        subject: '  USN not matching  ',
        description: '  Submitted 4SO21CS001 but verification remained pending.  ',
        pageUrl: 'https://hire-me.test/student/profile',
        diagnostics: { pathname: '/student/profile' },
      },
    )

    expect(result.id).toBe(reportId)
    expect(insertValues).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: studentId,
        reporterEmail: 'student@college.edu',
        reporterName: 'Aarav Student',
        reporterRole: 'student',
        subject: 'USN not matching',
        description: 'Submitted 4SO21CS001 but verification remained pending.',
        diagnostics: expect.objectContaining({
          pathname: '/student/profile',
          receivedAt: expect.any(String),
        }),
      }),
    )
  })

  it('stores anonymous visitor feedback with null userId when unauthenticated', async () => {
    const insertValues = vi.fn().mockReturnValue({
      returning: vi.fn().mockResolvedValue([{ id: reportId, userId: null }]),
    })

    const mockDb = {
      insert: vi.fn().mockReturnValue({ values: insertValues }),
    } as unknown as Database

    await submitFeedback(mockDb, undefined, {
      category: 'account_issue',
      severity: 'critical',
      subject: 'Login page unresponsive',
      description: 'Google sign-in popup closes immediately.',
      reporterEmail: 'blocked@college.edu',
    })

    expect(insertValues).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: null,
        reporterEmail: 'blocked@college.edu',
        reporterRole: 'anonymous',
      }),
    )
  })

  it('falls back to null userId if authenticated user has no domain user row yet', async () => {
    const insertValues = vi.fn().mockReturnValue({
      returning: vi.fn().mockResolvedValue([{ id: reportId, userId: null }]),
    })

    const mockDb = {
      select: vi.fn().mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            limit: vi.fn().mockResolvedValue([]),
          }),
        }),
      }),
      insert: vi.fn().mockReturnValue({ values: insertValues }),
    } as unknown as Database

    await submitFeedback(
      mockDb,
      { id: studentId, email: 'unsynced@college.edu', name: 'Unsynced User' },
      {
        category: 'bug',
        severity: 'medium',
        subject: 'Role select loop',
        description: 'Cannot proceed past role selection screen.',
      },
    )

    expect(insertValues).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: null,
        reporterEmail: 'unsynced@college.edu',
        reporterName: 'Unsynced User',
        reporterRole: 'authenticated',
      }),
    )
  })

  it('aggregates status counts and attaches resolver user info when listing', async () => {
    const reportRow = {
      id: reportId,
      userId: studentId,
      reporterEmail: 'student@college.edu',
      reporterName: 'Aarav Student',
      reporterRole: 'student',
      category: 'bug',
      severity: 'medium',
      subject: 'Profile save error',
      description: 'Throws 500 when saving skills.',
      pageUrl: '/student/profile/edit',
      diagnostics: {},
      status: 'resolved',
      adminNotes: 'Patched skills handler.',
      resolvedBy: adminId,
      resolvedAt: new Date('2026-12-05T08:00:00Z'),
      createdAt: new Date('2026-12-05T07:00:00Z'),
      updatedAt: new Date('2026-12-05T08:00:00Z'),
    }

    let selectCall = 0
    const mockDb = {
      select: vi.fn().mockImplementation(() => {
        selectCall += 1
        if (selectCall === 1) {
          // reports query
          return {
            from: vi.fn().mockReturnValue({
              where: vi.fn().mockReturnValue({
                orderBy: vi.fn().mockReturnValue({
                  limit: vi.fn().mockReturnValue({
                    offset: vi.fn().mockResolvedValue([reportRow]),
                  }),
                }),
              }),
            }),
          }
        }
        if (selectCall === 2) {
          // counts groupBy query
          return {
            from: vi.fn().mockReturnValue({
              groupBy: vi.fn().mockResolvedValue([
                { status: 'open', count: 2 },
                { status: 'resolved', count: 1 },
              ]),
            }),
          }
        }
        // resolvers query
        return {
          from: vi.fn().mockReturnValue({
            where: vi
              .fn()
              .mockResolvedValue([
                { id: adminId, fullName: 'Core Admin', email: 'admin@dk24.org' },
              ]),
          }),
        }
      }),
    } as unknown as Database

    const result = await listFeedbackReports(mockDb, {})

    expect(result.counts).toEqual({
      total: 3,
      open: 2,
      investigating: 0,
      resolved: 1,
      dismissed: 0,
    })
    expect(result.items[0]?.resolvedByUser).toEqual({
      id: adminId,
      fullName: 'Core Admin',
      email: 'admin@dk24.org',
    })
  })

  it('sets resolvedBy/resolvedAt on resolve and clears them when reopened', async () => {
    const existingRow = {
      id: reportId,
      status: 'open',
      resolvedAt: null,
    }

    const updateSet = vi.fn().mockReturnValue({
      where: vi.fn().mockReturnValue({
        returning: vi
          .fn()
          .mockResolvedValue([{ ...existingRow, status: 'resolved', resolvedBy: adminId }]),
      }),
    })

    const mockDb = {
      select: vi.fn().mockImplementation(() => ({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockImplementation(() => ({
            limit: vi.fn().mockResolvedValue([existingRow]),
            // For attachResolvers query
            then: (cb: (val: unknown[]) => unknown) =>
              Promise.resolve([
                { id: adminId, fullName: 'Core Admin', email: 'admin@dk24.org' },
              ]).then(cb),
          })),
        }),
      })),
      update: vi.fn().mockReturnValue({ set: updateSet }),
    } as unknown as Database

    const resolved = await updateFeedbackReport(mockDb, reportId, adminId, {
      status: 'resolved',
      adminNotes: '  Fixed bug  ',
    })

    expect(resolved.ok).toBe(true)
    expect(updateSet).toHaveBeenCalledWith(
      expect.objectContaining({
        status: 'resolved',
        resolvedBy: adminId,
        resolvedAt: expect.any(Date),
        adminNotes: 'Fixed bug',
      }),
    )

    // Reopening clears resolution fields
    await updateFeedbackReport(mockDb, reportId, adminId, { status: 'open' })
    expect(updateSet).toHaveBeenLastCalledWith(
      expect.objectContaining({
        status: 'open',
        resolvedBy: null,
        resolvedAt: null,
      }),
    )
  })
})
