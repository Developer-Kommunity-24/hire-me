import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import RecruiterDashboard from './page'
import * as recruiterApi from '@/lib/recruiter-api'
import * as postingsApi from '@/lib/postings-api'

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => '/dashboard/recruiter',
  useSearchParams: () => ({
    get: (key: string) => (key === 'jobId' ? 'all' : null),
  }),
}))

vi.mock('@/lib/recruiter-api', () => ({
  recruiterQueryKeys: {
    profile: ['recruiter', 'profile'],
  },
  fetchMyRecruiterProfile: vi.fn(),
  updateRecruiterProfile: vi.fn(),
  fetchPostingApplicants: vi.fn(),
  updateApplicationStatus: vi.fn(),
}))

vi.mock('@/lib/postings-api', () => ({
  recruiterPostingsQueryKey: ['postings', 'mine'],
  fetchMyPostings: vi.fn(),
}))

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  },
}))

function renderComponent() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  })
  return render(
    <QueryClientProvider client={queryClient}>
      <RecruiterDashboard />
    </QueryClientProvider>,
  )
}

describe('RecruiterDashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks()

    vi.mocked(recruiterApi.fetchMyRecruiterProfile).mockResolvedValue({
      id: 'recruiter-1',
      userId: 'user-1',
      companyName: 'Acme Innovations',
      companyMail: 'recruiting@acme.com',
      companyUrl: 'https://acme.com',
      headquartersLocation: 'Bengaluru',
    })

    vi.mocked(postingsApi.fetchMyPostings).mockResolvedValue([
      {
        id: 'posting-1',
        title: 'Full-Stack Intern',
        description: 'Internship role',
        stack: ['TypeScript', 'React'],
        status: 'active',
        employmentType: 'internship',
        workArrangement: 'remote',
        location: 'Remote',
        deadline: '2026-12-31',
        createdAt: '2026-11-10T12:00:00Z',
        updatedAt: '2026-11-10T12:00:00Z',
        applicants: 1,
        inReview: 0,
        interviewing: 0,
      },
    ])

    vi.mocked(recruiterApi.fetchPostingApplicants).mockResolvedValue([
      {
        id: 'app-1',
        studentId: 'student-1',
        status: 'applied',
        appliedAt: '2026-11-10T12:00:00Z',
        updatedAt: '2026-11-10T12:00:00Z',
        student: {
          fullName: 'Jane Doe',
          email: 'jane@example.com',
          headline: 'Full-Stack Developer',
          bio: 'Passionate builder focused on web systems.',
          openToWork: true,
          dk24Status: 'verified',
          resumeUrl: 'https://example.com/resume.pdf',
          githubUrl: 'https://github.com/janedoe',
          linkedinUrl: 'https://linkedin.com/in/janedoe',
          portfolioUrl: 'https://janedoe.dev',
          gradYear: 2026,
          school: 'Canara Engineering College',
          degree: 'B.E.',
          specialization: 'Computer Science',
          gpa: 9.1,
          location: 'Mangaluru',
          honors: 'Dean List',
          otherLinks: { kaggle: 'https://kaggle.com/janedoe' },
          phone: '+91 9876543210',
          skills: ['React', 'TypeScript'],
          projects: [
            {
              id: 'proj-1',
              title: 'Campus Portal',
              description: 'Built campus hiring portal',
              role: 'Lead Developer',
              contributions: 'API and UI',
              learnings: 'Drizzle ORM',
              skillsUsed: ['Hono', 'PostgreSQL'],
              liveUrl: 'https://portal.example.com',
              githubUrl: 'https://github.com/janedoe/portal',
            },
          ],
          experiences: [
            {
              id: 'exp-1',
              companyName: 'Tech Labs',
              role: 'Software Intern',
              startDate: '2026-05-01',
              endDate: '2026-07-31',
              contributions: 'Shipped REST endpoints',
            },
          ],
          achievements: [
            {
              id: 'ach-1',
              type: 'hackathon',
              title: 'DK24 Hackathon Winner',
              description: 'First place in web track',
              date: '2026-09-15',
            },
          ],
        },
      },
    ])
  })

  it('renders company name, metric cards, and applicants list from the API', async () => {
    renderComponent()

    await waitFor(() => {
      expect(screen.getByText(/Welcome back, Acme Innovations!/i)).toBeInTheDocument()
      expect(screen.getByText('Jane Doe')).toBeInTheDocument()
      expect(screen.getByText('Applied for: Full-Stack Intern')).toBeInTheDocument()
    })

    expect(screen.getByText('Active Jobs')).toBeInTheDocument()
    expect(screen.getByText('Total Applicants')).toBeInTheDocument()
    expect(screen.getByText('Pending Reviews')).toBeInTheDocument()
  })

  it('allows shortlisting an applied applicant directly without Under Review', async () => {
    vi.mocked(recruiterApi.updateApplicationStatus).mockResolvedValue({
      id: 'app-1',
      status: 'shortlisted',
    })

    renderComponent()

    await waitFor(() => {
      expect(screen.getByText('Jane Doe')).toBeInTheDocument()
    })

    expect(screen.queryByRole('tab', { name: /under review/i })).not.toBeInTheDocument()

    const shortlistButton = screen.getByRole('button', { name: /^shortlist$/i })
    expect(shortlistButton).toBeInTheDocument()

    fireEvent.click(shortlistButton)

    await waitFor(() => {
      expect(recruiterApi.updateApplicationStatus).toHaveBeenCalledWith('app-1', 'shortlisted')
    })
  })

  it('allows opening candidate profile details modal', async () => {
    renderComponent()

    await waitFor(() => {
      expect(screen.getByText('Jane Doe')).toBeInTheDocument()
    })

    const viewProfileButtons = screen.getAllByRole('button', { name: /view profile/i })
    fireEvent.click(viewProfileButtons[0]!)

    await waitFor(() => {
      expect(screen.getByText('Graduation Year: 2026')).toBeInTheDocument()
      expect(screen.getByText('View Resume')).toHaveAttribute(
        'href',
        'https://example.com/resume.pdf',
      )
      expect(screen.getByText('Passionate builder focused on web systems.')).toBeInTheDocument()
      expect(screen.getByText('Canara Engineering College')).toBeInTheDocument()
      expect(screen.getByText('Software Intern')).toBeInTheDocument()
      expect(screen.getByText('Campus Portal')).toBeInTheDocument()
      expect(screen.getByText('DK24 Hackathon Winner')).toBeInTheDocument()
      expect(screen.getByText('+91 9876543210')).toBeInTheDocument()
      expect(screen.getByRole('link', { name: 'GitHub Profile' })).toHaveAttribute(
        'href',
        'https://github.com/janedoe',
      )
      expect(screen.getByRole('link', { name: 'LinkedIn Profile' })).toHaveAttribute(
        'href',
        'https://linkedin.com/in/janedoe',
      )
      expect(screen.getByText('Portfolio')).toHaveAttribute('href', 'https://janedoe.dev')
      expect(screen.getByText('Kaggle')).toHaveAttribute('href', 'https://kaggle.com/janedoe')
    })
  })

  it('opens the full applicant profile modal when clicking directly on the applicant card', async () => {
    renderComponent()

    const applicantName = await screen.findByText('Jane Doe')
    fireEvent.click(applicantName)

    expect(await screen.findByRole('dialog', { name: /jane doe profile/i })).toBeInTheDocument()
    expect(screen.getByText('Passionate builder focused on web systems.')).toBeInTheDocument()
    expect(screen.getByText('Tech Labs')).toBeInTheDocument()
  })
})
