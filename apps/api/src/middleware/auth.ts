import { createMiddleware } from 'hono/factory'
import { env } from 'hono/adapter'
import {
  authenticateBearerHeader,
  expectedIssuer,
  jwksUrl,
  resolveRemoteKeySet,
  type AuthUser,
  type KeySetResolver,
} from './auth-core.js'

export type { AuthUser }
export { expectedIssuer, jwksUrl }

export type AuthVariables = { authUser: AuthUser }

type AuthBindings = { NEON_AUTH_BASE_URL: string }

/**
 * Builds the bearer-token authentication middleware.
 *
 * Exported as a factory so tests can supply a local JWKS instead of reaching
 * out to Neon. Production code should use {@link requireAuth}.
 */
export function createAuthMiddleware(options: { resolveKeySet?: KeySetResolver } = {}) {
  const resolveKeySet = options.resolveKeySet ?? resolveRemoteKeySet

  return createMiddleware<{ Bindings: AuthBindings; Variables: AuthVariables }>(async (c, next) => {
    const { NEON_AUTH_BASE_URL } = env<AuthBindings>(c)
    const result = await authenticateBearerHeader(
      c.req.header('Authorization'),
      NEON_AUTH_BASE_URL,
      resolveKeySet,
    )

    if (!result.ok) {
      return c.json({ error: result.message }, result.status)
    }

    c.set('authUser', result.authUser)
    await next()
  })
}

/** Rejects any request without a valid Neon Auth bearer token. */
export const requireAuth = createAuthMiddleware()
