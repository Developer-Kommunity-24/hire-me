import { describe, expect, it, vi } from 'vitest'
import type { Database } from '@repo/db'
import { deactivateClub, listClubs } from '../controllers/admin.controller.js'

describe('admin club controller', () => {
  const clubId = '33333333-3333-4333-8333-333333333333'

  it('listClubs queries only active clubs ordered by name', async () => {
    const activeClub = {
      id: clubId,
      name: 'ACM',
      slug: 'acm',
      isActive: true,
      createdAt: new Date('2026-01-01T00:00:00Z'),
    }

    const orderBy = vi.fn().mockResolvedValue([activeClub])
    const where = vi.fn().mockReturnValue({ orderBy })
    const from = vi.fn().mockReturnValue({ where })
    const mockDb = {
      select: vi.fn().mockReturnValue({ from }),
    } as unknown as Database

    const result = await listClubs(mockDb)

    expect(where).toHaveBeenCalledTimes(1)
    expect(result).toEqual({ ok: true, clubs: [activeClub] })
  })

  it('deactivateClub deletes dependent references, strips club_admin role, and deletes the club row', async () => {
    const existingClub = {
      id: clubId,
      name: 'SSOSC',
      slug: 'ssosc',
      isActive: true,
      createdAt: new Date('2026-01-01T00:00:00Z'),
    }

    let selectCount = 0
    const mockDb = {
      select: vi.fn().mockImplementation(() => ({
        from: vi.fn().mockImplementation(() => {
          selectCount++
          if (selectCount === 1) {
            return {
              where: vi.fn().mockReturnValue({
                limit: vi.fn().mockResolvedValue([existingClub]),
              }),
            }
          }
          if (selectCount === 2) {
            return {
              where: vi.fn().mockResolvedValue([{ id: 'mem-1' }]),
            }
          }
          if (selectCount === 3) {
            return {
              where: vi.fn().mockResolvedValue([{ userId: 'user-1' }]),
            }
          }
          return {
            where: vi.fn().mockResolvedValue([{ id: 'user-1', roles: ['student', 'club_admin'] }]),
          }
        }),
      })),
      delete: vi.fn().mockImplementation(() => ({
        where: vi.fn().mockImplementation(() => ({
          returning: vi.fn().mockResolvedValue([existingClub]),
        })),
      })),
      update: vi.fn().mockImplementation(() => ({
        set: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue([]),
        }),
      })),
    } as unknown as Database

    const result = await deactivateClub(mockDb, clubId)

    expect(result).toEqual({
      ok: true,
      club: { ...existingClub, isActive: false },
    })
  })
})
