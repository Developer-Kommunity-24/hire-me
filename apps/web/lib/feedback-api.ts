import type { FeedbackCategory } from '@/lib/schemas/feedback.schema'

export interface FeedbackPayload {
  category: FeedbackCategory
  message: string
  /** Optional contact email so the team can follow up. */
  email?: string
  /** Page the user was on, to help diagnose issues. */
  pagePath?: string
}

/**
 * Single entry point for sending feedback.
 *
 * TODO: the backend endpoint / internal portal does not exist yet (frontend-only scope).
 * When it does, replace the body of this function with an `apiFetch` call — the
 * dialog UI does not need to change.
 */
export async function submitFeedback(payload: FeedbackPayload): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 400))
  console.info('[feedback] stub submission (no backend yet):', payload)
}
