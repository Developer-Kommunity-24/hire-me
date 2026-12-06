import { describe, expect, it, vi } from 'vitest'
import type { Database } from '@repo/db'
import { listOwnPostings } from '../controllers/postings.controller.js'

function createSequentialSelectDb(results: unknown[][]) {
  let index = 0

  const makeChain = (rows: unknown[]) => {
    const promise = Promise.resolve(rows)
    return {
      from: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      orderBy: vi.fn().mockReturnValue(promise),
      then: promise.then.bind(promise),
      catch: promise.catch.bind(promise),
      finally: promise.finally.bind(promise),
    }
  }

  return {
    select: vi.fn(() => {
      const next = results[index] ?? []
      index += 1
      return makeChain(next)
    }),
  } as unknown as Database
}

describe('listOwnPostings', () => {
  const recruiterId = '11111111-1111-4111-8111-111111111111'

  it('returns an empty list without querying applications when recruiter has no postings', async () => {
    const db = createSequentialSelectDb([[]])

    const result = await listOwnPostings(db, recruiterId)

    expect(result).toEqual([])
    expect(db.select).toHaveBeenCalledTimes(1)
  })

  it('aggregates applicants, inReview, and interviewing counts per posting', async () => {
    const now = new Date('2026-12-01T10:00:00Z')
    const posting1 = {
      id: 'posting-1',
      recruiterId,
      title: 'Backend Developer',
      description: 'Build APIs',
      stack: ['Node.js'],
      employmentType: 'part_time',
      workArrangement: 'remote',
      seniorityLevel: null,
      compensation: null,
      location: 'Mudipu',
      deadline: '2099-12-31',
      status: 'active',
      createdAt: now,
      updatedAt: now,
    }
    const posting2 = {
      ...posting1,
      id: 'posting-2',
      title: 'Frontend Developer',
    }

    const db = createSequentialSelectDb([
      [posting1, posting2],
      [
        { postingId: 'posting-1', status: 'applied' },
        { postingId: 'posting-1', status: 'under_review' },
        { postingId: 'posting-1', status: 'under_review' },
        { postingId: 'posting-1', status: 'shortlisted' },
        { postingId: 'posting-1', status: 'accepted' },
      ],
    ])

    const result = await listOwnPostings(db, recruiterId)

    expect(result).toHaveLength(2)
    expect(result[0]).toMatchObject({
      id: 'posting-1',
      applicants: 5,
      inReview: 2,
      interviewing: 1,
    })
    expect(result[1]).toMatchObject({
      id: 'posting-2',
      applicants: 0,
      inReview: 0,
      interviewing: 0,
    })
  })
})
