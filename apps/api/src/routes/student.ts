import { Hono } from 'hono'
import { zValidator } from '@hono/zod-validator'
import { z } from 'zod'
import { createDb } from '@repo/db'
import { requireAuth } from '../middleware/auth.js'
import type { AuthVariables } from '../middleware/auth.js'
import { requireStudentRole } from '../middleware/student.js'
import type { StudentVariables } from '../middleware/student.js'
import type { DbVariables } from '../middleware/db.js'
import {
  getStudentProfile,
  updateStudentProfile,
  type UpdateProfilePayload,
} from '../controllers/student.controller.js'
import { handleValidationError } from '../utils/validation.js'

type StudentEnv = {
  Bindings: { DATABASE_URL: string; NEON_AUTH_BASE_URL: string }
  Variables: DbVariables & AuthVariables & StudentVariables
}

export const studentRouter = new Hono<StudentEnv>()

studentRouter.use('*', requireAuth, requireStudentRole())

// Reasonable upper bounds for free-text / array fields.
const MAX_SHORT_TEXT = 200 // headline, school, degree, specialization, urls
const MAX_LONG_TEXT = 2000 // bio, experienceSummary
const MAX_SKILL_LENGTH = 100
const MAX_SKILLS_COUNT = 50

const MAX_URL_LENGTH = 500
const DANGEROUS_SCHEME_RE = /^\s*(?:javascript|data|vbscript|file):/i

const safeProfileUrlSchema = z
  .string()
  .trim()
  .max(MAX_URL_LENGTH, `URL must be ${MAX_URL_LENGTH} characters or fewer.`)
  .refine((val) => !DANGEROUS_SCHEME_RE.test(val), 'Invalid URL scheme.')
  .nullable()
  .optional()
const gpaSchema = z
  .union([z.number(), z.string()])
  .nullable()
  .optional()
  .transform((val, ctx) => {
    if (val === undefined) return undefined
    if (val === null) return null
    const str = String(val).trim()
    if (str === '') return null
    const num = Number(str)
    if (Number.isNaN(num) || !/^\d+(\.\d+)?$/.test(str)) {
      ctx.addIssue({
        code: 'custom',
        message: 'GPA must be a numerical value.',
      })
      return z.NEVER
    }
    if (num < 0 || num > 10) {
      ctx.addIssue({
        code: 'custom',
        message: 'GPA must be between 0 and 10.',
      })
      return z.NEVER
    }
    return num
  })

export const updateStudentProfileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(1, 'Full name is required.')
    .max(MAX_SHORT_TEXT, `Full name must be ${MAX_SHORT_TEXT} characters or fewer.`)
    .optional(),
  bio: z
    .string()
    .max(MAX_LONG_TEXT, `Bio must be ${MAX_LONG_TEXT} characters or fewer.`)
    .nullable()
    .optional(),
  headline: z
    .string()
    .max(MAX_SHORT_TEXT, `Headline must be ${MAX_SHORT_TEXT} characters or fewer.`)
    .nullable()
    .optional(),
  gradYear: z
    .number()
    .int('Graduation year must be a valid year.')
    .min(1900, 'Graduation year must be a valid year.')
    .max(2100, 'Graduation year must be a valid year.')
    .nullable()
    .optional(),
  openToWork: z.boolean().optional(),
  resumeUrl: safeProfileUrlSchema,
  githubUrl: safeProfileUrlSchema,
  linkedinUrl: safeProfileUrlSchema,
  otherLinks: z.record(z.string(), z.unknown()).nullable().optional(),
  phone: z.string().nullable().optional(),
  skills: z
    .array(
      z
        .string()
        .trim()
        .min(1, 'Each skill must be a non-empty string.')
        .max(MAX_SKILL_LENGTH, `Each skill must be ${MAX_SKILL_LENGTH} characters or fewer.`),
    )
    .max(MAX_SKILLS_COUNT, `You can add at most ${MAX_SKILLS_COUNT} skills.`)
    .optional(),
  experienceRole: z
    .string()
    .max(MAX_SHORT_TEXT, `Role must be ${MAX_SHORT_TEXT} characters or fewer.`)
    .nullable()
    .optional(),
  experienceCompany: z
    .string()
    .max(MAX_SHORT_TEXT, `Company name must be ${MAX_SHORT_TEXT} characters or fewer.`)
    .nullable()
    .optional(),
  experienceSummary: z
    .string()
    .max(MAX_LONG_TEXT, `Experience summary must be ${MAX_LONG_TEXT} characters or fewer.`)
    .nullable()
    .optional(),
  school: z
    .string()
    .max(MAX_SHORT_TEXT, `School name must be ${MAX_SHORT_TEXT} characters or fewer.`)
    .nullable()
    .optional(),
  degree: z
    .string()
    .max(MAX_SHORT_TEXT, `Degree must be ${MAX_SHORT_TEXT} characters or fewer.`)
    .nullable()
    .optional(),
  gpa: gpaSchema,
  specialization: z
    .string()
    .max(MAX_SHORT_TEXT, `Specialization must be ${MAX_SHORT_TEXT} characters or fewer.`)
    .nullable()
    .optional(),
  portfolioUrl: safeProfileUrlSchema,
})

export type UpdateStudentProfileInput = z.infer<typeof updateStudentProfileSchema>

// Middleware to catch malformed JSON payloads gracefully
studentRouter.use('*', async (c, next) => {
  if (c.req.method === 'PUT' && c.req.path.endsWith('/profile')) {
    const contentType = c.req.header('Content-Type')
    if (contentType?.includes('application/json')) {
      try {
        await c.req.raw.clone().json()
      } catch {
        return c.json({ error: 'Bad Request', message: 'Invalid request.' }, 400)
      }
    }
  }
  await next()
})

// GET /api/student/profile
studentRouter.get('/profile', async (c) => {
  const authedUser = c.get('user')

  const db = c.var.db ?? (c.env?.DATABASE_URL ? createDb(c.env.DATABASE_URL) : undefined)
  if (!db) {
    console.error('[STUDENT_PROFILE] GET /profile failed: DB client not found')
    return c.json(
      { error: 'Internal Server Error', message: 'Unable to load profile right now.' },
      500,
    )
  }

  try {
    const profile = await getStudentProfile(db, authedUser.id)
    if (!profile) {
      return c.json({ error: 'Not Found', message: 'Student account not found.' }, 404)
    }
    return c.json(profile)
  } catch (err) {
    console.error('[STUDENT_PROFILE] GET /profile fetch failed:', err)
    return c.json(
      { error: 'Internal Server Error', message: 'Unable to load profile right now.' },
      500,
    )
  }
})

// PUT /api/student/profile
studentRouter.put(
  '/profile',
  zValidator('json', updateStudentProfileSchema, handleValidationError),
  async (c) => {
    const authedUser = c.get('user')
    const body: UpdateProfilePayload = c.req.valid('json')

    const db = c.var.db ?? (c.env?.DATABASE_URL ? createDb(c.env.DATABASE_URL) : undefined)
    if (!db) {
      console.error('[STUDENT_PROFILE] PUT /profile failed: DB client not found')
      return c.json(
        { error: 'Internal Server Error', message: 'Unable to update profile right now.' },
        500,
      )
    }

    try {
      const profile = await updateStudentProfile(db, authedUser.id, body)
      if (!profile) {
        return c.json({ error: 'Not Found', message: 'Student account not found.' }, 404)
      }
      return c.json(profile)
    } catch (err) {
      console.error('[STUDENT_PROFILE] PUT /profile update failed:', err)
      return c.json(
        { error: 'Internal Server Error', message: 'Failed to update profile. Please try again.' },
        500,
      )
    }
  },
)
