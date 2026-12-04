import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import CreatePostingDialog from './CreatePostingDialog'

describe('CreatePostingDialog', () => {
  it('displays human-readable labels for default select values', () => {
    const handleClose = vi.fn()
    const handleSubmit = vi.fn()

    render(<CreatePostingDialog isOpen={true} onClose={handleClose} onSubmit={handleSubmit} />)

    // Employment type default is 'full_time' -> should display 'Full-time'
    const employmentTrigger = screen.getByRole('combobox', { name: /select employment type/i })
    expect(employmentTrigger).toHaveTextContent('Full-time')
    expect(screen.queryByText('full_time')).not.toBeInTheDocument()

    // Work arrangement default is 'hybrid' -> should display 'Hybrid'
    const arrangementTrigger = screen.getByRole('combobox', { name: /select work arrangement/i })
    expect(arrangementTrigger).toHaveTextContent('Hybrid')
    expect(screen.queryByText('hybrid')).not.toBeInTheDocument()
  })

  it('limits location selection to DK-Udupi cluster cities with keyword search', () => {
    render(<CreatePostingDialog isOpen={true} onClose={vi.fn()} onSubmit={vi.fn()} />)

    const locationInput = screen.getByLabelText(/Location/i)
    fireEvent.focus(locationInput)
    fireEvent.change(locationInput, { target: { value: 'mangalore' } })

    const option = screen.getByRole('option', { name: /Mangaluru/i })
    fireEvent.mouseDown(option)
    expect(locationInput).toHaveValue('Mangaluru')

    fireEvent.change(locationInput, { target: { value: 'msez' } })
    fireEvent.mouseDown(screen.getByRole('option', { name: /Bajpe \/ Permude \(MSEZ\)/i }))
    expect(locationInput).toHaveValue('Bajpe / Permude (MSEZ)')

    // Cities outside DK-Udupi cluster (e.g. Malleshwaram) cannot be entered
    fireEvent.change(locationInput, { target: { value: 'Malleshwaram' } })
    expect(screen.getByText('Only DK–Udupi cluster cities are supported')).toBeInTheDocument()
    fireEvent.blur(locationInput)
    expect(locationInput).toHaveValue('Bajpe / Permude (MSEZ)')
  })

  it('supports description formatting and candidate view preview toggle', () => {
    render(<CreatePostingDialog isOpen={true} onClose={vi.fn()} onSubmit={vi.fn()} />)

    fireEvent.change(screen.getByLabelText(/Job Title/i), {
      target: { value: 'Frontend Engineer' },
    })

    const descriptionBox = screen.getByLabelText(/Description \(About the Role\)/i)
    fireEvent.change(descriptionBox, {
      target: { value: '## What You Will Do\n- Build **React** interfaces' },
    })

    fireEvent.change(screen.getByLabelText(/Tech Stack/i), {
      target: { value: 'React, TypeScript' },
    })

    // Toggle Preview mode
    fireEvent.click(screen.getByRole('button', { name: /Preview/i }))

    expect(screen.getByText('Candidate view preview before publishing.')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Frontend Engineer' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'About the Role' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'What You Will Do' })).toBeInTheDocument()
    expect(screen.getByText('React', { selector: 'strong' })).toBeInTheDocument()

    // Toggle back to edit mode
    const [backToEditButton] = screen.getAllByRole('button', { name: /Back to Edit/i })
    expect(backToEditButton).toBeDefined()
    if (backToEditButton) {
      fireEvent.click(backToEditButton)
    }
    expect(screen.getByLabelText(/Job Title/i)).toHaveValue('Frontend Engineer')
  })
})
