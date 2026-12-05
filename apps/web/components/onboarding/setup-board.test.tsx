import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { RecruiterSetupBoard } from './recruiter/recruiter-setup-board'
import { StudentSetupBoard } from './student-setup-board'

describe('StudentSetupBoard', () => {
  it('shows empty ghost tiles before fields are entered and updates live as values fill in', () => {
    const { rerender } = render(<StudentSetupBoard values={{}} currentStep={1} />)

    expect(screen.getByLabelText('Your vision board')).toBeInTheDocument()
    expect(screen.getByText('+ About You')).toBeInTheDocument()
    expect(screen.getByText('+ Education')).toBeInTheDocument()
    expect(screen.getByText('+ Skills')).toBeInTheDocument()

    rerender(
      <StudentSetupBoard
        currentStep={3}
        values={{
          fullName: 'Aarav Rao',
          headline: 'CS Undergrad',
          school: 'SJEC Vamanjoor',
          degree: 'B.E.',
          graduationYear: '2026',
          skills: ['TypeScript', 'React'],
          experienceRole: 'Frontend Intern',
          experienceCompany: 'Acme Labs',
          githubUrl: 'https://github.com/aarav',
        }}
      />,
    )

    expect(screen.getByLabelText("Aarav's vision board")).toBeInTheDocument()
    expect(screen.getByText('Aarav Rao')).toBeInTheDocument()
    expect(screen.getByText('CS Undergrad')).toBeInTheDocument()
    expect(screen.getByText('SJEC Vamanjoor')).toBeInTheDocument()
    expect(screen.getByText('TypeScript')).toBeInTheDocument()
    expect(screen.getByText('Frontend Intern')).toBeInTheDocument()
    expect(screen.getByText('GitHub')).toBeInTheDocument()
  })
})

describe('RecruiterSetupBoard', () => {
  it('renders live recruiter and company details across steps', () => {
    render(
      <RecruiterSetupBoard
        currentStep={2}
        values={{
          fullName: 'Maya Shenoy',
          jobTitle: 'Engineering Manager',
          companyName: 'Acme Labs',
          companyMail: 'hiring@acmelabs.in',
          headquartersLocation: 'Mangalore, Karnataka',
        }}
      />,
    )

    expect(screen.getByLabelText("Acme Labs's vision board")).toBeInTheDocument()
    expect(screen.getByText('Maya Shenoy')).toBeInTheDocument()
    expect(screen.getByText('Engineering Manager')).toBeInTheDocument()
    expect(screen.getByText('hiring@acmelabs.in')).toBeInTheDocument()
    expect(screen.getByText('Mangalore, Karnataka')).toBeInTheDocument()
  })
})
