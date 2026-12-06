import { beforeEach, describe, expect, it, vi } from 'vitest'

const { mockGet, mockPost } = vi.hoisted(() => ({
  mockGet: vi.fn(),
  mockPost: vi.fn(),
}))

vi.mock('@/lib/auth/server', () => ({
  getAuthHandler: () => ({
    GET: mockGet,
    POST: mockPost,
  }),
}))

import { GET, POST } from './route'

function makeContext(path: string[]) {
  return { params: Promise.resolve({ path }) }
}

describe('/api/auth/[...path] route', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('delegates GET requests directly to the Neon Auth handler', async () => {
    const upstream = Response.json({ session: null })
    mockGet.mockResolvedValue(upstream)

    const req = new Request('https://example.com/api/auth/get-session')
    const res = await GET(req, makeContext(['get-session']))

    expect(mockGet).toHaveBeenCalledTimes(1)
    expect(res).toBe(upstream)
  })

  it('clears both session_token and local.session_data cookies on sign-out even if upstream only clears one', async () => {
    const upstreamHeaders = new Headers({ 'content-type': 'application/json' })
    upstreamHeaders.append(
      'Set-Cookie',
      '__Secure-neon-auth.session_token=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax',
    )
    mockPost.mockResolvedValue(
      new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: upstreamHeaders,
      }),
    )

    const req = new Request('https://example.com/api/auth/sign-out', {
      method: 'POST',
      headers: {
        cookie:
          '__Secure-neon-auth.session_token=tok; __Secure-neon-auth.local.session_data=cached; better-auth.session_token=legacy',
      },
    })

    const res = await POST(req, makeContext(['sign-out']))
    const setCookies = res.headers.getSetCookie()

    expect(res.status).toBe(200)
    expect(
      setCookies.some(
        (c) => c.startsWith('__Secure-neon-auth.session_token=') && c.includes('Max-Age=0'),
      ),
    ).toBe(true)
    expect(
      setCookies.some(
        (c) => c.startsWith('__Secure-neon-auth.local.session_data=') && c.includes('Max-Age=0'),
      ),
    ).toBe(true)
    expect(
      setCookies.some((c) => c.startsWith('better-auth.session_token=') && c.includes('Max-Age=0')),
    ).toBe(true)
  })

  it('still clears auth cookies on sign-out when the upstream handler throws', async () => {
    mockPost.mockRejectedValue(new Error('Upstream unreachable'))

    const req = new Request('http://localhost:3000/api/auth/sign-out', {
      method: 'POST',
      headers: {
        cookie: 'neon-auth.session_token=tok; neon-auth.local.session_data=cached',
      },
    })

    const res = await POST(req, makeContext(['sign-out']))
    const setCookies = res.headers.getSetCookie()

    expect(res.status).toBe(200)
    expect(
      setCookies.some((c) => c.startsWith('neon-auth.session_token=') && c.includes('Max-Age=0')),
    ).toBe(true)
    expect(
      setCookies.some(
        (c) => c.startsWith('neon-auth.local.session_data=') && c.includes('Max-Age=0'),
      ),
    ).toBe(true)
    expect(
      setCookies.some(
        (c) => c.startsWith('__Secure-neon-auth.session_token=') && c.includes('Max-Age=0'),
      ),
    ).toBe(true)
    expect(
      setCookies.some(
        (c) => c.startsWith('__Secure-neon-auth.local.session_data=') && c.includes('Max-Age=0'),
      ),
    ).toBe(true)
  })

  it('does not attach cookie-clearing headers to non-sign-out POST requests', async () => {
    const upstream = Response.json({ ok: true })
    mockPost.mockResolvedValue(upstream)

    const req = new Request('https://example.com/api/auth/sign-in/social', { method: 'POST' })
    const res = await POST(req, makeContext(['sign-in', 'social']))

    expect(res).toBe(upstream)
    expect(res.headers.getSetCookie()).toHaveLength(0)
  })
})
