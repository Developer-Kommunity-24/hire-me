import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import { createElement, type ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import * as apiClient from '@/lib/api-client'
import type { StudentProfileResponse } from '@/components/student-profile/api'
import { ONBOARDING_QUERY_KEYS, useSaveStudentProfile } from './use-onboarding'

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  },
}))

const mockSavedProfile: StudentProfileResponse = {
  id: 'student-1',
  email: 'alex@example.com',
  fullName: 'Alex Rivera',
  headline: 'CS Student',
  bio: 'Building full-stack apps',
  gradYear: 2026,
  openToWork: false,
  resumeUrl: 'https://example.com/resume.pdf',
  githubUrl: 'https://github.com/alexrivera',
  linkedinUrl: 'https://linkedin.com/in/alexrivera',
  otherLinks: {
    school: 'SJEC',
    degree: 'B.E. / B.Tech',
    gpa: 3.8,
    specialization: 'Computer Science',
    portfolioUrl: 'https://alexrivera.dev',
  },
  dk24Status: 'none',
  phone: null,
  completionPercentage: 85,
  skills: ['React', 'TypeScript'],
  experienceRole: 'Frontend Intern',
  experienceCompany: 'Acme Corp',
  experienceSummary: null,
  school: 'SJEC',
  degree: 'B.E. / B.Tech',
  gpa: 3.8,
  specialization: 'Computer Science',
  portfolioUrl: 'https://alexrivera.dev',
}

describe('useSaveStudentProfile', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('sets student role, persists all onboarding fields via PUT /api/student/profile, and updates cache', async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    })
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries')

    const calls: Array<{ path: string; method?: string; body?: unknown }> = []
    vi.spyOn(apiClient, 'apiFetch').mockImplementation(async (path, init) => {
      calls.push({ path: String(path), method: init?.method, body: init?.body })
      if (path === '/api/users/me/role') {
        return { user: { id: 'student-1', roles: ['student'] } } as never
      }
      if (path === '/api/student/profile') {
        return mockSavedProfile as never
      }
      return {} as never
    })

    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(QueryClientProvider, { client: queryClient }, children)

    const { result } = renderHook(() => useSaveStudentProfile(), { wrapper })

    await result.current.mutateAsync({
      fullName: 'Alex Rivera',
      headline: 'CS Student',
      bio: 'Building full-stack apps',
      avatarKey: '',
      school: 'SJEC',
      degree: 'B.E. / B.Tech',
      graduationYear: '2026',
      gpa: '3.8 / 4.0',
      specialization: 'Computer Science',
      skills: ['React', 'TypeScript'],
      experienceRole: 'Frontend Intern',
      experienceCompany: 'Acme Corp',
      experienceSummary: '',
      githubUrl: 'https://github.com/alexrivera',
      linkedinUrl: 'https://linkedin.com/in/alexrivera',
      portfolioUrl: 'https://alexrivera.dev',
      resumeUrl: 'https://example.com/resume.pdf',
    })

    expect(calls).toHaveLength(2)
    expect(calls[0]).toEqual({
      path: '/api/users/me/role',
      method: 'PATCH',
      body: { role: 'student' },
    })
    expect(calls[1]).toEqual({
      path: '/api/student/profile',
      method: 'PUT',
      body: {
        fullName: 'Alex Rivera',
        headline: 'CS Student',
        bio: 'Building full-stack apps',
        gradYear: 2026,
        school: 'SJEC',
        degree: 'B.E. / B.Tech',
        gpa: 3.8,
        specialization: 'Computer Science',
        skills: ['React', 'TypeScript'],
        experienceRole: 'Frontend Intern',
        experienceCompany: 'Acme Corp',
        experienceSummary: null,
        githubUrl: 'https://github.com/alexrivera',
        linkedinUrl: 'https://linkedin.com/in/alexrivera',
        portfolioUrl: 'https://alexrivera.dev',
        resumeUrl: 'https://example.com/resume.pdf',
      },
    })

    await waitFor(() => {
      expect(queryClient.getQueryData(ONBOARDING_QUERY_KEYS.studentProfile)).toEqual(
        mockSavedProfile,
      )
    })

    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ONBOARDING_QUERY_KEYS.currentUser })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ONBOARDING_QUERY_KEYS.studentProfile })
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: ONBOARDING_QUERY_KEYS.studentExperience,
    })
  })
})
