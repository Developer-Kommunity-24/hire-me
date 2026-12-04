import type { ImgHTMLAttributes } from 'react'
import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import PrivacyPolicyPage from './page'

vi.mock('next/image', () => ({
  default: (props: ImgHTMLAttributes<HTMLImageElement>) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img {...props} alt={props.alt ?? ''} />
  ),
}))

describe('PrivacyPolicyPage', () => {
  it('renders the privacy policy heading and key sections', () => {
    render(<PrivacyPolicyPage />)

    expect(screen.getByRole('heading', { level: 1, name: /privacy policy/i })).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 2, name: /1\. overview & who we are/i }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 2, name: /2\. information we collect/i }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 2, name: /6\. data retention & your choices/i }),
    ).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: /9\. contact us/i })).toBeInTheDocument()
  })

  it('includes contact email and navigation links', () => {
    render(<PrivacyPolicyPage />)

    const emailLink = screen.getByRole('link', { name: /dk24consortium@gmail\.com/i })
    expect(emailLink).toHaveAttribute('href', 'mailto:dk24consortium@gmail.com')

    expect(screen.getByRole('link', { name: /back to home/i })).toHaveAttribute('href', '/')
    expect(screen.getByRole('link', { name: /get started/i })).toHaveAttribute('href', '/login')
  })
})
