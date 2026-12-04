import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Providers } from '@/app/providers'
import LoginPage from './page'

// ==========================================
// MOCKS
// ==========================================

const { socialMock, pushMock, replaceMock } = vi.hoisted(() => ({
  socialMock: vi.fn(),
  pushMock: vi.fn(),
  replaceMock: vi.fn(),
}))

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock, replace: replaceMock }),
}))

vi.mock('@/lib/auth/client', () => ({
  authClient: {
    signIn: { social: socialMock },
    useSession: () => ({ data: null, isPending: false }),
  },
}))

// The illustration is ~1000 lines of animated SVG and irrelevant here.
vi.mock('./CharactersScene', () => ({
  CharactersScene: () => <div data-testid="characters-scene" />,
}))

function renderWithProviders(ui: React.ReactElement) {
  return render(<Providers>{ui}</Providers>)
}

// ==========================================
// TESTS
// ==========================================

describe('LoginPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    socialMock.mockResolvedValue({ error: null })
  })

  it('renders the Google sign-in option without email form or sign-up toggle', () => {
    renderWithProviders(<LoginPage />)

    expect(
      screen.getByRole('heading', { level: 1, name: /sign in to hire me/i }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /hire me by dk24 home/i })).toHaveAttribute('href', '/')
    expect(screen.getByRole('link', { name: /back to home/i })).toHaveAttribute('href', '/')
    expect(screen.getByLabelText('Your vision board')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /continue with google/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /privacy policy/i })).toHaveAttribute(
      'href',
      '/privacy',
    )
    expect(screen.queryByLabelText(/email/i)).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /continue with email/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /sign up/i })).not.toBeInTheDocument()
  })

  it('starts the Google handshake and returns to role selection', async () => {
    renderWithProviders(<LoginPage />)

    fireEvent.click(screen.getByRole('button', { name: /continue with google/i }))

    await waitFor(() => {
      expect(socialMock).toHaveBeenCalledWith({
        provider: 'google',
        callbackURL: '/role-select',
      })
    })
  })

  it('shows an inline loading state on the button while the handshake starts', async () => {
    renderWithProviders(<LoginPage />)

    const googleBtn = screen.getByRole('button', { name: /continue with google/i })
    fireEvent.click(googleBtn)

    expect(await screen.findByText(/taking you to google/i)).toBeInTheDocument()
    expect(googleBtn).toBeDisabled()
    expect(screen.getByLabelText('Your vision board')).toBeInTheDocument()
  })

  it('surfaces a failure to start the handshake', async () => {
    socialMock.mockResolvedValue({ error: { message: 'Provider unavailable' } })

    renderWithProviders(<LoginPage />)
    fireEvent.click(screen.getByRole('button', { name: /continue with google/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Provider unavailable')
  })
})
