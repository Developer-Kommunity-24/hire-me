import { describe, expect, it } from 'vitest'
import { cn, formatDate, formatRelativeTime, getInitials } from './utils'

describe('utils', () => {
  describe('cn', () => {
    it('merges class names and handles conditionals correctly', () => {
      const isHidden = false
      expect(cn('px-2 py-1', 'bg-brand', isHidden && 'hidden')).toBe('px-2 py-1 bg-brand')
      expect(cn('p-4', 'p-2')).toBe('p-2')
    })
  })

  describe('getInitials', () => {
    it('returns empty string or fallback for empty/null inputs', () => {
      expect(getInitials('')).toBe('')
      expect(getInitials(null)).toBe('')
      expect(getInitials(undefined, 'U')).toBe('U')
      expect(getInitials('   ', 'CO')).toBe('CO')
    })

    it('extracts two characters for single word names', () => {
      expect(getInitials('Google')).toBe('GO')
      expect(getInitials('Ananya')).toBe('AN')
    })

    it('extracts first and last initials for multi-word names', () => {
      expect(getInitials('Ananya Rao')).toBe('AR')
      expect(getInitials('John Middle Doe')).toBe('JD')
      expect(getInitials('Acme Corporation Labs')).toBe('AL')
    })
  })

  describe('formatDate', () => {
    it('formats a date string correctly', () => {
      const formatted = formatDate('2026-03-15T10:00:00.000Z')
      expect(formatted).toContain('2026')
      expect(formatted).toContain('Mar')
    })

    it('handles null/undefined gracefully', () => {
      expect(formatDate(null)).toBe('')
      expect(formatDate(undefined)).toBe('')
      expect(formatDate('invalid-date')).toBe('')
    })
  })

  describe('formatRelativeTime', () => {
    it('returns "just now" for dates within 60 seconds', () => {
      expect(formatRelativeTime(Date.now() - 10000)).toBe('just now')
    })

    it('returns minutes ago for dates within an hour', () => {
      expect(formatRelativeTime(Date.now() - 5 * 60 * 1000)).toBe('5m ago')
    })

    it('returns hours ago for dates within a day', () => {
      expect(formatRelativeTime(Date.now() - 3 * 3600 * 1000)).toBe('3h ago')
    })

    it('returns days ago for dates within a week', () => {
      expect(formatRelativeTime(Date.now() - 2 * 86400 * 1000)).toBe('2d ago')
    })

    it('handles invalid inputs gracefully', () => {
      expect(formatRelativeTime(null)).toBe('')
      expect(formatRelativeTime('invalid')).toBe('')
    })
  })
})
