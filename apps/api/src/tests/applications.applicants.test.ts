import { describe, expect, it, vi } from 'vitest'
import type { Database } from '@repo/db'
import { listApplicantsForPosting } from '../controllers/applications.controller.js'

function createSequentialSelectDb(results: unknown[][]) {
  let index = 0

  const makeChain = (rows: unknown[]) => {
    const promise = Promise.resolve(rows)
    const chain = {
      from: vi.fn().mockReturnThis(),
      innerJoin: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      orderBy: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnValue(promise),
      then: promise.then.bind(promise),
      catch: promise.catch.bind(promise),
      finally: promise.finally.bind(promise),
    }
    return chain
  }

  return {
    select: vi.fn(() => {
      const next = results[index] ?? []
      index += 1
      return makeChain(next)
    }),
  } as unknown as Database
}

describe('listApplicantsForPosting', () => {
  const recruiterId = '11111111-1111-4111-8111-111111111111'
  const postingId = '22222222-2222-4222-8222-222222222222'
  const studentId = '33333333-3333-4333-8333-333333333333'

  it('returns null when the posting is not owned by the recruiter', async () => {
    const db = createSequentialSelectDb([[]])

    const result = await listApplicantsForPosting(db, recruiterId, postingId)

    expect(result).toBeNull()
  })

  it('returns an empty array without extra queries when there are no applicants', async () => {
    const db = createSequentialSelectDb([[{ id: postingId }], []])

    const result = await listApplicantsForPosting(db, recruiterId, postingId)

    expect(result).toEqual([])
    expect(db.select).toHaveBeenCalledTimes(2)
  })

  it('hydrates full student profile details for each applicant', async () => {
    const appliedAt = new Date('2026-11-10T12:00:00Z')
    const updatedAt = new Date('2026-11-10T12:00:00Z')

    const db = createSequentialSelectDb([
      [{ id: postingId }],
      [
        {
          id: 'app-1',
          studentId,
          status: 'applied',
          appliedAt,
          updatedAt,
          student: {
            fullName: 'Jane Doe',
            email: 'jane@example.com',
            headline: 'Full-Stack Developer',
            bio: 'Passionate builder focused on web systems.',
            openToWork: true,
            dk24Status: 'verified',
            resumeUrl: 'https://example.com/resume.pdf',
            githubUrl: 'https://github.com/janedoe',
            linkedinUrl: 'https://linkedin.com/in/janedoe',
            gradYear: 2026,
            otherLinks: {
              school: 'Canara Engineering College',
              degree: 'B.E.',
              specialization: 'Computer Science',
              gpa: 9.1,
              portfolioUrl: 'https://janedoe.dev',
              location: 'Mangaluru',
              honors: 'Dean List',
              kaggle: 'https://kaggle.com/janedoe',
            },
          },
        },
      ],
      [{ studentId, phone: '+91 9876543210' }],
      [
        { studentId, skill: 'React' },
        { studentId, skill: 'TypeScript' },
      ],
      [
        {
          id: 'proj-1',
          studentId,
          title: 'Campus Portal',
          description: 'Built campus hiring portal',
          role: 'Lead Developer',
          contributions: 'API and UI',
          learnings: 'Drizzle ORM',
          skillsUsed: ['TypeScript', 'Hono'],
          liveUrl: 'https://portal.example.com',
          githubUrl: 'https://github.com/janedoe/portal',
        },
      ],
      [
        {
          id: 'exp-1',
          studentId,
          companyName: 'Tech Labs',
          role: 'Software Intern',
          startDate: '2026-05-01',
          endDate: '2026-07-31',
          contributions: 'Shipped REST endpoints',
        },
      ],
      [
        {
          id: 'ach-1',
          studentId,
          type: 'hackathon',
          title: 'DK24 Hackathon Winner',
          description: 'First place in web track',
          date: '2026-09-15',
        },
      ],
    ])

    const result = await listApplicantsForPosting(db, recruiterId, postingId)

    expect(result).toHaveLength(1)
    expect(result?.[0]).toEqual({
      id: 'app-1',
      studentId,
      status: 'applied',
      appliedAt,
      updatedAt,
      student: {
        fullName: 'Jane Doe',
        email: 'jane@example.com',
        headline: 'Full-Stack Developer',
        bio: 'Passionate builder focused on web systems.',
        openToWork: true,
        dk24Status: 'verified',
        resumeUrl: 'https://example.com/resume.pdf',
        githubUrl: 'https://github.com/janedoe',
        linkedinUrl: 'https://linkedin.com/in/janedoe',
        portfolioUrl: 'https://janedoe.dev',
        gradYear: 2026,
        school: 'Canara Engineering College',
        degree: 'B.E.',
        specialization: 'Computer Science',
        gpa: 9.1,
        location: 'Mangaluru',
        honors: 'Dean List',
        otherLinks: {
          school: 'Canara Engineering College',
          degree: 'B.E.',
          specialization: 'Computer Science',
          gpa: 9.1,
          portfolioUrl: 'https://janedoe.dev',
          location: 'Mangaluru',
          honors: 'Dean List',
          kaggle: 'https://kaggle.com/janedoe',
        },
        phone: '+91 9876543210',
        skills: ['React', 'TypeScript'],
        projects: [
          {
            id: 'proj-1',
            title: 'Campus Portal',
            description: 'Built campus hiring portal',
            role: 'Lead Developer',
            contributions: 'API and UI',
            learnings: 'Drizzle ORM',
            skillsUsed: ['TypeScript', 'Hono'],
            liveUrl: 'https://portal.example.com',
            githubUrl: 'https://github.com/janedoe/portal',
          },
        ],
        experiences: [
          {
            id: 'exp-1',
            companyName: 'Tech Labs',
            role: 'Software Intern',
            startDate: '2026-05-01',
            endDate: '2026-07-31',
            contributions: 'Shipped REST endpoints',
          },
        ],
        achievements: [
          {
            id: 'ach-1',
            type: 'hackathon',
            title: 'DK24 Hackathon Winner',
            description: 'First place in web track',
            date: '2026-09-15',
          },
        ],
      },
    })
  })
})
