import { z } from 'zod'

/**
 * Parses various date string formats (e.g. "JUN 2023", "2023-06", "06/2023", "2023", "Present").
 */
export function parseDateString(dateStr?: string): Date | null {
  if (!dateStr) return null
  const trimmed = dateStr.trim()
  if (!trimmed) return null
  if (/^(present|current|now)$/i.test(trimmed)) {
    // Treat 'Present' as future/ongoing
    return new Date(9999, 11, 31)
  }

  // Handle format like "JUN 2023" or "June 2023" or "Jan, 2023"
  const monthYearMatch = trimmed.match(/^([a-zA-Z]+)[,\s/-]+(\d{4})$/)
  if (monthYearMatch && monthYearMatch[1] && monthYearMatch[2]) {
    const d = new Date(`${monthYearMatch[1]} 1, ${monthYearMatch[2]}`)
    if (!isNaN(d.getTime())) return d
  }

  // Handle numeric format like "06/2023" or "6-2023"
  const numMonthYear = trimmed.match(/^(\d{1,2})[\s/-]+(\d{4})$/)
  if (numMonthYear && numMonthYear[1] && numMonthYear[2]) {
    const month = parseInt(numMonthYear[1], 10) - 1
    const year = parseInt(numMonthYear[2], 10)
    return new Date(year, month, 1)
  }

  // Handle Year only like "2023"
  const yearOnly = trimmed.match(/^(\d{4})$/)
  if (yearOnly && yearOnly[1]) {
    return new Date(parseInt(yearOnly[1], 10), 0, 1)
  }

  const direct = Date.parse(trimmed)
  if (!isNaN(direct)) {
    return new Date(direct)
  }

  return null
}

/**
 * Validates that start date comes before or on end date.
 */
export function isDateOrderValid(startDate?: string, endDate?: string): boolean {
  if (!startDate || !endDate) return true
  const start = parseDateString(startDate)
  const end = parseDateString(endDate)
  if (!start || !end) return true
  return start.getTime() <= end.getTime()
}

/**
 * Extracts the four-digit graduation year from values such as "2025", "May 2025",
 * or "Class of 2025". Returns null when no valid year is present.
 */
export function parseGraduationYear(value?: string): number | null {
  if (!value) return null
  const match = value.match(/\b(19\d{2}|20\d{2}|2100)\b/)
  if (!match?.[0]) return null
  const year = Number(match[0])
  return year >= 1900 && year <= 2100 ? year : null
}

/**
 * Parses GPA in forms like "3.9 / 4.0", "3.9/4.0", "3.9", "9.2 / 10.0".
 */
export function parseGpa(val: string): { score: number; scale?: number } | null {
  const trimmed = val.trim()
  if (!trimmed) return null

  const scaleMatch = trimmed.match(/^(\d+(\.\d+)?)\s*\/\s*(\d+(\.\d+)?)$/)
  if (scaleMatch && scaleMatch[1] && scaleMatch[3]) {
    const score = parseFloat(scaleMatch[1])
    const scale = parseFloat(scaleMatch[3])
    if (isNaN(score) || isNaN(scale) || scale <= 0) return null
    return { score, scale }
  }

  const singleMatch = trimmed.match(/^(\d+(\.\d+)?)$/)
  if (singleMatch && singleMatch[1]) {
    const score = parseFloat(singleMatch[1])
    if (isNaN(score)) return null
    return { score }
  }

  return null
}

/**
 * GitHub URL schema: allows empty string or valid GitHub URL / handle with github.com
 */
export const githubUrlSchema = z.string().refine(
  (val: string) => {
    if (!val || val.trim() === '') return true
    return /^(https?:\/\/)?(www\.)?github\.com\/[a-zA-Z0-9_.-]+(\/.*)?$/i.test(val.trim())
  },
  {
    message: 'Invalid GitHub URL format (e.g. github.com/username or https://github.com/username)',
  },
)

const optionalUrlSchema = z.string().refine(
  (val: string) => {
    if (!val || val.trim() === '') return true
    try {
      new URL(val.trim())
      return true
    } catch {
      return false
    }
  },
  { message: 'Invalid URL format' },
)

/**
 * GPA schema: validates non-empty string and valid numerical range.
 */
export const gpaSchema = z
  .string()
  .min(1, 'GPA is required')
  .refine(
    (val: string) => {
      const parsed = parseGpa(val)
      if (!parsed) return false
      if (parsed.scale !== undefined) {
        return parsed.score >= 0 && parsed.score <= parsed.scale
      }
      return parsed.score >= 0 && parsed.score <= 10.0
    },
    {
      message: 'Invalid GPA (must be between 0.0 and 4.0 or score / scale, e.g. 3.9 / 4.0)',
    },
  )

/**
 * GPA schema for optional profile fields. Empty values are allowed because the
 * backend permits a null GPA.
 */
export const optionalGpaSchema = z.string().refine(
  (val: string) => {
    if (!val || val.trim() === '') return true
    const parsed = parseGpa(val)
    if (!parsed) return false
    if (parsed.scale !== undefined) {
      return parsed.score >= 0 && parsed.score <= parsed.scale
    }
    return parsed.score >= 0 && parsed.score <= 10.0
  },
  {
    message: 'Invalid GPA (must be between 0.0 and 4.0 or score / scale, e.g. 3.9 / 4.0)',
  },
)

/**
 * Raw object schema for experience items.
 */
export const experienceItemObjectSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(1, 'Position / role is required'),
  company: z.string().min(1, 'Company is required'),
  location: z.string(),
  duration: z.string(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  achievements: z.array(z.string()),
})

export type ExperienceItem = z.infer<typeof experienceItemObjectSchema>

/**
 * Experience item schema with date ordering validation.
 */
export const experienceItemSchema = experienceItemObjectSchema.refine(
  (data: ExperienceItem) => isDateOrderValid(data.startDate, data.endDate),
  {
    message: 'End date must be after start date',
    path: ['endDate'],
  },
)

/**
 * Raw object schema for project items.
 */
export const projectItemObjectSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(1, 'Project title is required'),
  description: z.string().min(1, 'Project description is required'),
  tags: z.array(z.string()),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
})

export type ProjectItem = z.infer<typeof projectItemObjectSchema>

/**
 * Project item schema with date ordering validation.
 */
export const projectItemSchema = projectItemObjectSchema.refine(
  (data: ProjectItem) => isDateOrderValid(data.startDate, data.endDate),
  {
    message: 'End date must be after start date',
    path: ['endDate'],
  },
)

/**
 * Skill category schema.
 */
export const skillCategorySchema = z.object({
  label: z.string(),
  skills: z.array(z.string()),
  iconD: z.string().optional(),
})

/**
 * Profile info schema with required fields and format validation.
 *
 * Only the full name is required. The remaining fields are optional in the
 * backend profile API, so the form must allow partially completed profiles.
 */
export const profileDataSchema = z.object({
  name: z.string().min(1, 'Full name is required'),
  degree: z.string(),
  university: z.string().optional(),
  graduationYear: z.string().optional(),
  location: z.string(),
  github: githubUrlSchema,
  email: z.string().refine((val: string) => !val || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val), {
    message: 'Invalid email address',
  }),
  resumeLink: optionalUrlSchema.optional(),
  photoUrl: z.string(),
  isVerified: z.boolean(),
  bio: z.string().max(2000, 'Bio must be 2000 characters or fewer'),
  phone: z.string(),
  linkedin: optionalUrlSchema,
  portfolio: optionalUrlSchema,
  openToWork: z.boolean(),
  completionPercentage: z.number().min(0).max(100),
  otherLinks: z.array(
    z
      .object({
        label: z.string(),
        url: optionalUrlSchema,
      })
      .superRefine((item, ctx) => {
        const hasLabel = item.label.trim() !== ''
        const hasUrl = item.url.trim() !== ''
        if (hasLabel && !hasUrl) {
          ctx.addIssue({
            code: 'custom',
            path: ['url'],
            message: 'URL is required when a label is provided',
          })
        }
        if (hasUrl && !hasLabel) {
          ctx.addIssue({
            code: 'custom',
            path: ['label'],
            message: 'Label is required when a URL is provided',
          })
        }
      }),
  ),
})

/**
 * Academics schema. All fields are optional in the backend profile API, so
 * validation only applies when a value is present.
 */
export const academicDataSchema = z.object({
  gpa: optionalGpaSchema,
  major: z.string(),
  minor: z.string(),
  honors: z.string(),
  expectedGraduation: z.string().refine(
    (val: string) => {
      if (!val || val.trim() === '') return true
      return parseGraduationYear(val) !== null
    },
    { message: 'Expected graduation must include a four-digit year (e.g. 2025)' },
  ),
  school: z.string(),
})

/**
 * Complete reusable profile form schema.
 */
export const profileFormSchema = z.object({
  profile: profileDataSchema,
  experiences: z.array(experienceItemSchema),
  projects: z.array(projectItemSchema),
  skills: z.array(skillCategorySchema),
  academics: academicDataSchema,
})

export type ProfileDataValues = z.infer<typeof profileDataSchema>
export type ExperienceItemValues = z.infer<typeof experienceItemSchema>
export type ProjectItemValues = z.infer<typeof projectItemSchema>
export type SkillCategoryValues = z.infer<typeof skillCategorySchema>
export type AcademicDataValues = z.infer<typeof academicDataSchema>
export type ProfileFormValues = z.infer<typeof profileFormSchema>
