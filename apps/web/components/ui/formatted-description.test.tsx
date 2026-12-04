import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { FormattedDescription, RichDescriptionEditor } from './formatted-description'

describe('FormattedDescription', () => {
  it('renders headings, lists, bold, italic, and inline code safely', () => {
    const content = [
      '## Key Responsibilities',
      'Build **fast** UI with *React* and `TypeScript`.',
      '- Ship clean features',
      '- Collaborate with engineers',
      '1. Review pull requests',
      '2. Mentor interns',
    ].join('\n')

    const { container } = render(<FormattedDescription content={content} />)

    expect(screen.getByRole('heading', { name: 'Key Responsibilities' })).toBeInTheDocument()
    expect(container.querySelector('strong')).toHaveTextContent('fast')
    expect(container.querySelector('em')).toHaveTextContent('React')
    expect(container.querySelector('code')).toHaveTextContent('TypeScript')
    expect(container.querySelectorAll('ul li')).toHaveLength(2)
    expect(container.querySelectorAll('ol li')).toHaveLength(2)
  })

  it('escapes raw HTML text instead of injecting tags', () => {
    const { container } = render(<FormattedDescription content="<script>alert(1)</script>" />)
    expect(container.querySelector('script')).toBeNull()
    expect(screen.getByText('<script>alert(1)</script>')).toBeInTheDocument()
  })

  it('renders fallback text when description is empty', () => {
    render(<FormattedDescription content="   " />)
    expect(screen.getByText('No description provided.')).toBeInTheDocument()
  })
})

describe('RichDescriptionEditor', () => {
  it('inserts formatting syntax when toolbar buttons are clicked', () => {
    const onChange = vi.fn()
    render(<RichDescriptionEditor id="desc" value="" onChange={onChange} />)

    fireEvent.click(screen.getByRole('button', { name: 'Bold' }))
    expect(onChange).toHaveBeenLastCalledWith('**bold text**')

    fireEvent.click(screen.getByRole('button', { name: 'Heading' }))
    expect(onChange).toHaveBeenLastCalledWith('## Section Heading')

    fireEvent.click(screen.getByRole('button', { name: 'Bullet List' }))
    expect(onChange).toHaveBeenLastCalledWith('- List item')

    fireEvent.click(screen.getByRole('button', { name: 'Numbered List' }))
    expect(onChange).toHaveBeenLastCalledWith('1. First item')
  })
})
