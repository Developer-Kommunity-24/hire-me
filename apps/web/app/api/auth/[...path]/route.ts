import { getAuthHandler } from '@/lib/auth/server'

/** Context object Next passes for the catch-all segment. */
type RouteContext = { params: Promise<{ path: string[] }> }

const AUTH_COOKIE_PREFIXES = [
  '__Secure-neon-auth.',
  'neon-auth.',
  '__Secure-better-auth.',
  'better-auth.',
] as const

const KNOWN_NEON_AUTH_COOKIES = [
  '__Secure-neon-auth.session_token',
  '__Secure-neon-auth.local.session_data',
  '__Secure-neon-auth.session_challenge',
  '__Secure-neon-auth.session_challange',
  'neon-auth.session_token',
  'neon-auth.local.session_data',
  'neon-auth.session_challenge',
  'neon-auth.session_challange',
] as const

function isAuthCookieName(name: string): boolean {
  return AUTH_COOKIE_PREFIXES.some((prefix) => name.startsWith(prefix))
}

function extractIncomingAuthCookieNames(cookieHeader: string | null): string[] {
  if (!cookieHeader) return []

  const names: string[] = []
  for (const part of cookieHeader.split(';')) {
    const eqIndex = part.indexOf('=')
    if (eqIndex <= 0) continue
    const name = part.slice(0, eqIndex).trim()
    if (name && isAuthCookieName(name)) {
      names.push(name)
    }
  }
  return names
}

function getClearedCookieNames(headers: Headers): Set<string> {
  const cleared = new Set<string>()
  const setCookies =
    typeof headers.getSetCookie === 'function'
      ? headers.getSetCookie()
      : headers.get('set-cookie')
        ? [headers.get('set-cookie') as string]
        : []

  for (const header of setCookies) {
    const eqIndex = header.indexOf('=')
    if (eqIndex <= 0) continue
    const name = header.slice(0, eqIndex).trim()
    const lower = header.toLowerCase()
    if (lower.includes('max-age=0') || lower.includes('expires=thu, 01 jan 1970')) {
      cleared.add(name)
    }
  }

  return cleared
}

function isHttpsRequest(request: Request): boolean {
  const forwardedProto = request.headers.get('x-forwarded-proto')
  if (forwardedProto) {
    return forwardedProto.split(',')[0]?.trim().toLowerCase() === 'https'
  }
  try {
    return new URL(request.url).protocol === 'https:'
  } catch {
    return false
  }
}

function buildExpiredCookieHeader(name: string, isHttps: boolean): string {
  const secure = name.startsWith('__Secure-') || isHttps ? '; Secure' : ''
  return `${name}=; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; SameSite=Lax${secure}`
}

function withClearedAuthCookies(request: Request, response: Response): Response {
  const headers = new Headers(response.headers)
  const alreadyCleared = getClearedCookieNames(headers)
  const https = isHttpsRequest(request)

  const cookiesToClear = new Set<string>([
    ...KNOWN_NEON_AUTH_COOKIES,
    ...extractIncomingAuthCookieNames(request.headers.get('cookie')),
  ])

  for (const name of cookiesToClear) {
    if (!alreadyCleared.has(name)) {
      headers.append('Set-Cookie', buildExpiredCookieHeader(name, https))
    }
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  })
}

/**
 * Proxies Better Auth traffic to Neon Auth.
 *
 * Covers the OAuth redirect and callback, session reads, sign-out, and
 * `GET /api/auth/token`, which mints the short-lived JWT the API Worker accepts.
 */
export function GET(request: Request, context: RouteContext) {
  return getAuthHandler().GET(request, context)
}

export async function POST(request: Request, context: RouteContext) {
  const { path } = await context.params
  const routePath = path.join('/')

  if (routePath === 'sign-out') {
    let response: Response
    try {
      response = await getAuthHandler().POST(request, context)
    } catch {
      response = Response.json({ success: true }, { status: 200 })
    }
    return withClearedAuthCookies(request, response)
  }

  return getAuthHandler().POST(request, context)
}
