import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Providers } from '@/app/providers'
import AddMembers from './AddMemberForm'

const { apiFetchMock, toastSuccessMock } = vi.hoisted(() => ({
  apiFetchMock: vi.fn(),
  toastSuccessMock: vi.fn(),
}))

vi.mock('@/lib/api-client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api-client')>()
  return { ...actual, apiFetch: apiFetchMock }
})

vi.mock('sonner', async (importOriginal) => {
  const actual = await importOriginal<typeof import('sonner')>()
  return {
    ...actual,
    toast: {
      ...actual.toast,
      success: toastSuccessMock,
    },
  }
})

function renderComponent() {
  return render(
    <Providers>
      <AddMembers />
    </Providers>,
  )
}

describe('AddMemberForm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('submits new member and notifies when DK24 badge is awarded', async () => {
    apiFetchMock.mockResolvedValueOnce({
      data: {
        id: 'm-1',
        fullName: 'Alice Smith',
        usn: '1DK24CS001',
        email: 'alice@college.edu',
        addedAt: '2026-04-01T00:00:00.000Z',
        isVerified: true,
      },
    })

    renderComponent()

    fireEvent.change(screen.getByPlaceholderText('Full Name'), {
      target: { value: 'Alice Smith' },
    })
    fireEvent.change(screen.getByPlaceholderText('USN'), {
      target: { value: '1dk24cs001' },
    })
    fireEvent.change(screen.getByPlaceholderText('Email'), {
      target: { value: 'alice@college.edu' },
    })

    fireEvent.click(screen.getByRole('button', { name: 'Add Member' }))

    await waitFor(() => {
      expect(apiFetchMock).toHaveBeenCalledWith('/api/clubs/members', {
        method: 'POST',
        body: {
          fullName: 'Alice Smith',
          usn: '1DK24CS001',
          email: 'alice@college.edu',
        },
      })
      expect(toastSuccessMock).toHaveBeenCalledWith('Alice Smith added with DK24 verified badge.')
    })
  })
})
