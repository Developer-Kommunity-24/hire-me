import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, apiFetch, getErrorMessage } from './api-client'

describe('getErrorMessage', () => {
  it('returns the message from ApiError instances', () => {
    expect(getErrorMessage(new ApiError(400, 'Invalid input.'), 'Fallback')).toBe('Invalid input.')
  })

  it('hides unexpected runtime or network Error messages behind the fallback', () => {
    expect(getErrorMessage(new TypeError('Failed to fetch'), 'Could not save')).toBe(
      'Could not save',
    )
    expect(
      getErrorMessage(new Error('Cannot read properties of undefined'), 'Something went wrong'),
    ).toBe('Something went wrong')
  })
})

describe('apiFetch', () => {
  const fetchMock = vi.fn()

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.clearAllMocks()
  })

  it('never leaks 5xx server error bodies or status codes', async () => {
    fetchMock
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ token: 'jwt-token' }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ error: 'relation "student_profiles" does not exist' }), {
          status: 500,
          headers: { 'content-type': 'application/json' },
        }),
      )

    await expect(apiFetch('/api/student/profile')).rejects.toThrow(
      'Something went wrong. Please try again.',
    )
  })

  it('surfaces clean 4xx validation messages without status codes', async () => {
    fetchMock
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ token: 'jwt-token' }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error: 'Validation Error',
            message: 'Invalid input. Please check your details and try again.',
          }),
          {
            status: 400,
            headers: { 'content-type': 'application/json' },
          },
        ),
      )

    await expect(apiFetch('/api/student/profile', { method: 'PUT', body: {} })).rejects.toThrow(
      'Invalid input. Please check your details and try again.',
    )
  })
})
