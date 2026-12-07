/**
 * Browser-side client for the Hono API Worker.
 *
 * The session cookie is HttpOnly and never leaves this app, so requests to the
 * Worker are authenticated with a short-lived JWT fetched from our own auth
 * proxy instead.
 */

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8787'

/** Error carrying the HTTP status of a failed API call. */
export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export interface ApiFetchOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'
  /** Serialised as JSON when present. */
  body?: unknown
}

const SESSION_EXPIRED_MESSAGE = 'Your session has expired. Please sign in again.'
const DEFAULT_ERROR_MESSAGE = 'Something went wrong. Please try again.'

/**
 * Extracts a safe, user-facing error message from an unknown thrown value.
 * Only surfaces explicit `ApiError` messages; unexpected runtime or network
 * errors fall back to `fallback` so internal details are never shown.
 */
export function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError && error.message.trim()) {
    return error.message
  }

  return fallback
}

let inFlightTokenPromise: Promise<string> | null = null

/**
 * Asks the auth proxy for a JWT the Worker will accept.
 *
 * Deduplicates concurrent in-flight token requests so parallel hooks on page
 * load share a single `/api/auth/token` round trip.
 */
async function fetchAccessToken(): Promise<string> {
  if (inFlightTokenPromise) {
    return inFlightTokenPromise
  }

  inFlightTokenPromise = (async () => {
    const response = await fetch('/api/auth/token', {
      headers: { accept: 'application/json' },
    })

    if (!response.ok) {
      throw new ApiError(401, SESSION_EXPIRED_MESSAGE)
    }

    const payload: unknown = await response.json()
    const token =
      typeof payload === 'object' && payload !== null && 'token' in payload
        ? (payload as { token: unknown }).token
        : null

    if (typeof token !== 'string' || !token) {
      throw new ApiError(401, SESSION_EXPIRED_MESSAGE)
    }

    return token
  })()

  try {
    return await inFlightTokenPromise
  } finally {
    inFlightTokenPromise = null
  }
}

/**
 * Calls the API Worker with a bearer token attached.
 *
 * @param path - Path beginning with `/`, e.g. `/api/users/me`.
 * @throws {ApiError} When the session cannot be exchanged for a token, or the
 *   Worker responds with a non-2xx status.
 */
export async function apiFetch<T>(path: string, options: ApiFetchOptions = {}): Promise<T> {
  const { method = 'GET', body } = options
  const token = await fetchAccessToken()
  const hasBody = body !== undefined

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: {
      authorization: `Bearer ${token}`,
      ...(hasBody ? { 'content-type': 'application/json' } : {}),
    },
    ...(hasBody ? { body: JSON.stringify(body) } : {}),
  })

  if (!response.ok) {
    let message = DEFAULT_ERROR_MESSAGE

    if (response.status < 500) {
      try {
        const errorBody: unknown = await response.json()

        if (typeof errorBody === 'object' && errorBody !== null) {
          const record = errorBody as { error?: unknown; message?: unknown }
          if (typeof record.message === 'string' && record.message.trim()) {
            message = record.message
          } else if (typeof record.error === 'string' && record.error.trim()) {
            message = record.error
          }
        }
      } catch {
        // Non-JSON error body — keep the generic message.
      }
    }

    throw new ApiError(response.status, message)
  }

  return (await response.json()) as T
}
