import { z } from 'zod'

export const FEEDBACK_CATEGORIES = ['bug', 'suggestion', 'other'] as const

export type FeedbackCategory = (typeof FEEDBACK_CATEGORIES)[number]

export const FEEDBACK_CATEGORY_LABELS: Record<FeedbackCategory, string> = {
  bug: 'Bug or something broken',
  suggestion: 'Suggestion',
  other: 'Other',
}

export const FEEDBACK_MESSAGE_MIN = 10
export const FEEDBACK_MESSAGE_MAX = 2000

export const feedbackSchema = z.object({
  category: z.enum(FEEDBACK_CATEGORIES),
  message: z
    .string()
    .trim()
    .min(FEEDBACK_MESSAGE_MIN, `Please share at least ${FEEDBACK_MESSAGE_MIN} characters`)
    .max(FEEDBACK_MESSAGE_MAX, `Please keep it under ${FEEDBACK_MESSAGE_MAX} characters`),
  // Optional: empty string means "no email given".
  email: z.union([z.literal(''), z.string().trim().email('Enter a valid email address')]),
})

export type FeedbackFormValues = z.infer<typeof feedbackSchema>
