import { createMiddleware } from 'hono/factory'
import { env } from 'hono/adapter'
import {
  authenticateBearerHeader,
  resolveRemoteKeySet,
  type AuthUser,
  type KeySetResolver,
} from './auth-core.js'

export type OptionalAuthVariables = { authUser?: AuthUser }

type AuthBindings = { NEON_AUTH_BASE_URL: string }

/**
 * Attaches `authUser` when a valid bearer token is supplied, while allowing
 * unauthenticated requests (e.g. feedback submitted from `/login`) to proceed.
 */
export function createOptionalAuthMiddleware(options: { resolveKeySet?: KeySetResolver } = {}) {
  const resolveKeySet = options.resolveKeySet ?? resolveRemoteKeySet

  return createMiddleware<{ Bindings: AuthBindings; Variables: OptionalAuthVariables }>(
    async (c, next) => {
      const header = c.req.header('Authorization')
      if (header?.startsWith('Bearer ')) {
        const { NEON_AUTH_BASE_URL } = env<AuthBindings>(c)
        const result = await authenticateBearerHeader(header, NEON_AUTH_BASE_URL, resolveKeySet)
        if (result.ok) {
          c.set('authUser', result.authUser)
        }
      }
      await next()
    },
  )
}

/** Populates `authUser` if a valid bearer token is present, without failing otherwise. */
export const optionalAuth = createOptionalAuthMiddleware()
