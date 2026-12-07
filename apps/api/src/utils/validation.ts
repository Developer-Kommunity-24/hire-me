import type { Context } from 'hono'

export const VALIDATION_ERROR_MESSAGE = 'Invalid input. Please check your details and try again.'

/**
 * Shared `@hono/zod-validator` hook that returns a clean, user-facing 400
 * response without exposing Zod issue paths, field names, or schema internals.
 */
export function handleValidationError(
  result: { success: boolean; error?: unknown },
  c: Context,
): Response | void {
  if (!result.success) {
    const details =
      result.error && typeof result.error === 'object' && 'issues' in result.error
        ? (result.error as { issues?: unknown }).issues
        : result.error
    console.warn(`[VALIDATION] ${c.req.method} ${c.req.path} failed:`, details)
    return c.json(
      {
        error: 'Validation Error',
        message: VALIDATION_ERROR_MESSAGE,
      },
      400,
    )
  }
}
