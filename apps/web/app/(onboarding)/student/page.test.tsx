import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import StudentOnboardingPage from './page'

const mockPush = vi.fn()
const mockReplace = vi.fn()

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
  }),
}))

vi.mock('@/lib/hooks/use-auth', () => ({
  useAuth: () => ({
    user: {
      id: 'user-1',
      name: 'Test User',
      email: 'test@example.com',
      roles: [],
      hasAccount: false,
    },
    isLoading: false,
  }),
}))

vi.mock('@/lib/hooks/use-onboarding', () => ({
  useSaveStudentProfile: () => ({
    mutateAsync: vi.fn(),
    isPending: false,
  }),
}))

describe('StudentOnboardingPage step gating', () => {
  const storage = new Map<string, string>()

  beforeEach(() => {
    storage.clear()
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      value: {
        getItem: (key: string) => storage.get(key) ?? null,
        setItem: (key: string, value: string) => {
          storage.set(key, value)
        },
        removeItem: (key: string) => {
          storage.delete(key)
        },
        clear: () => {
          storage.clear()
        },
      },
    })
    mockPush.mockClear()
    mockReplace.mockClear()
  })

  it('disables future stepper steps until previous steps are completed', () => {
    render(<StudentOnboardingPage />)

    const step1Tab = screen.getByRole('tab', { name: /Step 1: Basic Info/i })
    const step2Tab = screen.getByRole('tab', { name: /Step 2: Education/i })
    const step3Tab = screen.getByRole('tab', { name: /Step 3: Skills & Exp/i })
    const step4Tab = screen.getByRole('tab', { name: /Step 4: Profiles/i })

    expect(step1Tab).not.toBeDisabled()
    expect(step2Tab).toBeDisabled()
    expect(step3Tab).toBeDisabled()
    expect(step4Tab).toBeDisabled()

    fireEvent.click(step2Tab)
    expect(screen.getByRole('heading', { name: /Personal Information/i })).toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: /Education & Academics/i }),
    ).not.toBeInTheDocument()
  })

  it('blocks advancing from Step 1 when required fields are incomplete, then unlocks Step 2 once valid', async () => {
    render(<StudentOnboardingPage />)

    const fullNameInput = screen.getByPlaceholderText(/Alex Rivera/i)
    fireEvent.change(fullNameInput, { target: { value: '' } })
    fireEvent.click(screen.getByRole('button', { name: /Next/i }))
    expect(await screen.findByText('Full name must be at least 2 characters')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /Personal Information/i })).toBeInTheDocument()

    fireEvent.change(fullNameInput, {
      target: { value: 'Aarav Rao' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Next/i }))

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Education & Academics/i })).toBeInTheDocument()
    })

    expect(screen.getByRole('tab', { name: /Step 1: Basic Info/i })).not.toBeDisabled()
    expect(screen.getByRole('tab', { name: /Step 2: Education/i })).not.toBeDisabled()
    expect(screen.getByRole('tab', { name: /Step 3: Skills & Exp/i })).toBeDisabled()
    expect(screen.getByRole('tab', { name: /Step 4: Profiles/i })).toBeDisabled()

    // Can still navigate backward to Step 1
    fireEvent.click(screen.getByRole('tab', { name: /Step 1: Basic Info/i }))
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Personal Information/i })).toBeInTheDocument()
    })

    // Step 2 stays unlocked after returning to Step 1
    expect(screen.getByRole('tab', { name: /Step 2: Education/i })).not.toBeDisabled()
  })

  it('preserves entered progress when going back to Step 1 and across remounts', async () => {
    const { unmount } = render(<StudentOnboardingPage />)

    fireEvent.change(screen.getByPlaceholderText(/Alex Rivera/i), {
      target: { value: 'Aarav Rao' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Next/i }))

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Education & Academics/i })).toBeInTheDocument()
    })

    const schoolInput = screen.getByLabelText(/School \/ University/i)
    fireEvent.focus(schoolInput)
    fireEvent.change(schoolInput, { target: { value: 'sjec' } })
    fireEvent.mouseDown(
      screen.getByRole('option', { name: /St\. Joseph Engineering College \(SJEC\), Vamanjoor/i }),
    )

    fireEvent.click(screen.getByRole('button', { name: /^Back$/i }))

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Personal Information/i })).toBeInTheDocument()
    })
    expect(screen.getByPlaceholderText(/Alex Rivera/i)).toHaveValue('Aarav Rao')
    expect(screen.getByRole('tab', { name: /Step 2: Education/i })).not.toBeDisabled()

    fireEvent.click(screen.getByRole('tab', { name: /Step 2: Education/i }))
    await waitFor(() => {
      expect(screen.getByLabelText(/School \/ University/i)).toHaveValue(
        'St. Joseph Engineering College (SJEC), Vamanjoor',
      )
    })

    // Remounting restores step, highestStep, and field values from draft
    unmount()
    render(<StudentOnboardingPage />)

    await waitFor(() => {
      expect(screen.getByLabelText(/School \/ University/i)).toHaveValue(
        'St. Joseph Engineering College (SJEC), Vamanjoor',
      )
    })
  })

  it('shows SearchableCombobox with Other option for B.E. / B.Tech and plain text input for other degrees', async () => {
    render(<StudentOnboardingPage />)

    fireEvent.change(screen.getByPlaceholderText(/Alex Rivera/i), {
      target: { value: 'Ayaan BIT' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Next/i }))

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Education & Academics/i })).toBeInTheDocument()
    })

    // Before selecting B.E. / B.Tech, specialization is a plain text input
    const specInitial = screen.getByLabelText(/Specialization \/ Major/i)
    expect(specInitial).not.toHaveAttribute('role', 'combobox')

    // Selecting B.E. / B.Tech switches specialization to SearchableCombobox
    const degreeInput = screen.getByLabelText(/^Degree/i)
    fireEvent.focus(degreeInput)
    fireEvent.mouseDown(screen.getByRole('option', { name: /B\.E\. \/ B\.Tech/i }))

    const specCombobox = screen.getByLabelText(/Specialization \/ Major/i)
    expect(specCombobox).toHaveAttribute('role', 'combobox')

    fireEvent.focus(specCombobox)
    expect(
      screen.getByRole('option', { name: /Other \(enter custom specialization\)/i }),
    ).toBeInTheDocument()

    fireEvent.change(specCombobox, { target: { value: 'cse(icb)' } })
    fireEvent.mouseDown(
      screen.getByRole('option', {
        name: /Computer Science & Engineering \(IoT & Cyber Security including Blockchain Technology\)/i,
      }),
    )
    expect(specCombobox).toHaveValue(
      'Computer Science & Engineering (IoT & Cyber Security including Blockchain Technology)',
    )

    // Switching to another degree (e.g. B.C.A.) switches specialization back to plain text input
    fireEvent.focus(degreeInput)
    fireEvent.mouseDown(screen.getByRole('option', { name: /B\.C\.A\./i }))

    const specTextInput = screen.getByLabelText(/Specialization \/ Major/i)
    expect(specTextInput).not.toHaveAttribute('role', 'combobox')
    fireEvent.change(specTextInput, { target: { value: 'Cloud Computing' } })
    expect(specTextInput).toHaveValue('Cloud Computing')
  })
})
