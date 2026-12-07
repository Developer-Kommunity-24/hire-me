import { describe, expect, it, vi } from 'vitest'

import { app } from '../app.js'

const DATABASE_URL = 'postgresql://user:pass@db.test/hireme'

process.env.DATABASE_URL = DATABASE_URL

describe('api', () => {
  it('reports healthy', async () => {
    const res = await app.request('/health', {}, { DATABASE_URL })

    expect(res.status).toBe(200)
    await expect(res.json()).resolves.toEqual({ status: 'ok' })
  })

  it('returns a greeting', async () => {
    const res = await app.request('/api/hello', {}, { DATABASE_URL })

    expect(res.status).toBe(200)
    await expect(res.json()).resolves.toEqual({ message: 'Hello from Hono' })
  })

  it('404s an unknown route', async () => {
    const res = await app.request('/nope', {}, { DATABASE_URL })

    expect(res.status).toBe(404)
    await expect(res.json()).resolves.toEqual({ error: 'Not found' })
  })

  it('sanitizes unhandled errors without leaking internal details', async () => {
    const { Hono } = await import('hono')
    const { handleValidationError } = await import('../utils/validation.js')
    const { zValidator } = await import('@hono/zod-validator')
    const { z } = await import('zod')

    const sub = new Hono()
    sub.post(
      '/check',
      zValidator('json', z.object({ internal_db_col: z.string().min(1) }), handleValidationError),
      (c) => c.json({ ok: true }),
    )

    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    try {
      const res = await sub.request('/check', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({}),
      })

      expect(res.status).toBe(400)
      const body = (await res.json()) as Record<string, unknown>
      expect(body).toEqual({
        error: 'Validation Error',
        message: 'Invalid input. Please check your details and try again.',
      })
      expect(JSON.stringify(body)).not.toContain('internal_db_col')
      expect(body).not.toHaveProperty('issues')
      expect(warnSpy).toHaveBeenCalledWith(
        '[VALIDATION] POST /check failed:',
        expect.arrayContaining([expect.objectContaining({ path: ['internal_db_col'] })]),
      )
    } finally {
      warnSpy.mockRestore()
    }
  })
})
