import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import StudentJobsPage from './page'

const mockReplace = vi.fn()

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: mockReplace }),
}))

vi.mock('@/lib/hooks/use-auth', () => ({
  useAuth: () => ({
    user: {
      id: 'student-1',
      name: 'Test Student',
      email: 'student@example.com',
      roles: ['student'],
    },
    isLoading: false,
  }),
}))

vi.mock('@/components/common/Header', () => ({
  default: () => <header data-testid="mock-header" />,
}))

const sampleApiPostings = [
  {
    id: 'job-1',
    title: 'Frontend Engineer Intern',
    description: 'Build accessible web apps with React.',
    stack: ['React', 'TypeScript'],
    employmentType: 'internship' as const,
    workArrangement: 'remote' as const,
    compensation: '₹25,000/mo',
    location: 'Remote',
    recruiter: { companyName: 'Acme Labs' },
  },
  {
    id: 'job-2',
    title: 'Backend Python Developer',
    description: 'Design scalable REST APIs and microservices.',
    stack: ['Python', 'PostgreSQL'],
    employmentType: 'full_time' as const,
    workArrangement: 'hybrid' as const,
    compensation: '₹12 LPA',
    location: 'Mangaluru',
    recruiter: { companyName: 'DataPulse' },
  },
]

function renderPage() {
  const client = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  })

  return render(
    <QueryClientProvider client={client}>
      <StudentJobsPage />
    </QueryClientProvider>,
  )
}

describe('StudentJobsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = new URL(typeof input === 'string' ? input : input.toString())
      const q = (url.searchParams.get('q') ?? '').trim().toLowerCase()
      const stacks = url.searchParams.getAll('stack').map((s) => s.toLowerCase())

      const filtered = sampleApiPostings.filter((posting) => {
        const matchesQuery =
          !q ||
          q.split(/[\s,]+/).every((term) => {
            const haystack = [
              posting.title,
              posting.description,
              posting.location,
              posting.recruiter.companyName,
              ...posting.stack,
            ]
              .join(' ')
              .toLowerCase()
            return haystack.includes(term)
          })

        const matchesStack =
          stacks.length === 0 || posting.stack.some((skill) => stacks.includes(skill.toLowerCase()))

        return matchesQuery && matchesStack
      })

      return new Response(
        JSON.stringify({
          data: filtered,
          meta: {
            page: 1,
            limit: 20,
            total: filtered.length,
            totalPages: 1,
            hasNext: false,
            hasPrev: false,
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      )
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('searches jobs by title, skills, and keywords via q parameter', async () => {
    renderPage()

    expect(await screen.findByText('Frontend Engineer Intern')).toBeInTheDocument()
    expect(screen.getByText('Backend Python Developer')).toBeInTheDocument()

    const searchInput = screen.getByLabelText(/search jobs by title, skills, or keywords/i)

    // Search by keyword in description ("microservices")
    fireEvent.change(searchInput, { target: { value: 'microservices' } })

    await waitFor(() => {
      expect(screen.getByText('Backend Python Developer')).toBeInTheDocument()
      expect(screen.queryByText('Frontend Engineer Intern')).not.toBeInTheDocument()
    })

    // Search by skill ("TypeScript")
    fireEvent.change(searchInput, { target: { value: 'TypeScript' } })

    await waitFor(() => {
      expect(screen.getByText('Frontend Engineer Intern')).toBeInTheDocument()
      expect(screen.queryByText('Backend Python Developer')).not.toBeInTheDocument()
    })

    // Search by job title ("Python Developer")
    fireEvent.change(searchInput, { target: { value: 'Python Developer' } })

    await waitFor(() => {
      expect(screen.getByText('Backend Python Developer')).toBeInTheDocument()
      expect(screen.queryByText('Frontend Engineer Intern')).not.toBeInTheDocument()
    })
  })

  it('filters jobs using the Skills filter input and suggested skill chips', async () => {
    renderPage()

    expect(await screen.findByText('Frontend Engineer Intern')).toBeInTheDocument()

    const skillInput = screen.getByLabelText(/^skills$/i)
    await act(async () => {
      fireEvent.change(skillInput, { target: { value: 'Python' } })
      fireEvent.keyDown(skillInput, { key: 'Enter' })
    })

    await waitFor(() => {
      expect(screen.getByText('Backend Python Developer')).toBeInTheDocument()
      expect(screen.queryByText('Frontend Engineer Intern')).not.toBeInTheDocument()
    })

    expect(screen.getByRole('button', { name: 'Remove Python skill' })).toBeInTheDocument()

    // Remove the skill filter
    fireEvent.click(screen.getByRole('button', { name: 'Remove Python skill' }))

    await waitFor(() => {
      expect(screen.getByText('Frontend Engineer Intern')).toBeInTheDocument()
      expect(screen.getByText('Backend Python Developer')).toBeInTheDocument()
    })
  })

  it('toggles a skill filter when clicking a skill pill on a job card', async () => {
    renderPage()

    expect(await screen.findByText('Frontend Engineer Intern')).toBeInTheDocument()

    const cardSkillButton = screen.getByRole('button', { name: 'React', pressed: false })
    fireEvent.click(cardSkillButton)

    await waitFor(() => {
      expect(screen.getByText('Frontend Engineer Intern')).toBeInTheDocument()
      expect(screen.queryByText('Backend Python Developer')).not.toBeInTheDocument()
    })

    expect(screen.getByRole('button', { name: 'Clear all filters' })).toBeInTheDocument()
  })
})
