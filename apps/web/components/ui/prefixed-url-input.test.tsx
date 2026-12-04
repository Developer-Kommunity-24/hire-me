import { useState } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import {
  GITHUB_STRIP_PATTERN,
  LINKEDIN_STRIP_PATTERN,
  PrefixedUrlInput,
} from './prefixed-url-input'

describe('PrefixedUrlInput', () => {
  it('displays only the username portion and persists the full GitHub URL', () => {
    const onChange = vi.fn()
    render(
      <PrefixedUrlInput
        id="gh"
        value="https://github.com/alexrivera"
        onChange={onChange}
        prefix="https://github.com/"
        displayPrefix="github.com/"
        stripPattern={GITHUB_STRIP_PATTERN}
      />,
    )

    const input = screen.getByRole('textbox')
    expect(input).toHaveValue('alexrivera')
    expect(screen.getByText('github.com/')).toBeInTheDocument()

    fireEvent.change(input, { target: { value: 'newuser' } })
    expect(onChange).toHaveBeenCalledWith('https://github.com/newuser')
  })

  it('strips pasted full URLs and leading @ so the prefix is not duplicated', () => {
    const onChange = vi.fn()

    function ControlledLinkedIn() {
      const [val, setVal] = useState('')
      return (
        <PrefixedUrlInput
          value={val}
          onChange={(next) => {
            setVal(next)
            onChange(next)
          }}
          prefix="https://linkedin.com/in/"
          displayPrefix="linkedin.com/in/"
          stripPattern={LINKEDIN_STRIP_PATTERN}
        />
      )
    }

    render(<ControlledLinkedIn />)

    const input = screen.getByRole('textbox')
    fireEvent.change(input, { target: { value: 'https://www.linkedin.com/in/aarav-rao/' } })
    expect(onChange).toHaveBeenLastCalledWith('https://linkedin.com/in/aarav-rao')
    expect(input).toHaveValue('aarav-rao')

    fireEvent.change(input, { target: { value: '@aarav-rao' } })
    expect(onChange).toHaveBeenLastCalledWith('https://linkedin.com/in/aarav-rao')

    fireEvent.change(input, { target: { value: '' } })
    expect(onChange).toHaveBeenLastCalledWith('')
  })
})
