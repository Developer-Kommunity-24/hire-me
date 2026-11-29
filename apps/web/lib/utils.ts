import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function getInitials(name?: string | null, fallback = ''): string {
  if (!name || !name.trim()) return fallback
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return fallback
  const first = parts[0]
  if (!first) return fallback
  if (parts.length === 1) return first.slice(0, 2).toUpperCase()
  const last = parts[parts.length - 1] ?? ''
  return ((first[0] ?? '') + (last[0] ?? '')).toUpperCase()
}

export function formatDate(
  date: string | Date | number | null | undefined,
  options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric' },
  locale: string = 'en-US',
): string {
  if (!date) return ''
  try {
    const d = typeof date === 'object' && date instanceof Date ? date : new Date(date)
    if (isNaN(d.getTime())) return ''
    return d.toLocaleDateString(locale, options)
  } catch {
    return ''
  }
}

export function formatRelativeTime(date: string | Date | number | null | undefined): string {
  if (!date) return ''
  try {
    const d = typeof date === 'object' && date instanceof Date ? date : new Date(date)
    if (isNaN(d.getTime())) return ''
    const now = Date.now()
    const diff = Math.floor((now - d.getTime()) / 1000)

    if (diff < 60) return 'just now'
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
    if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`
    return formatDate(d)
  } catch {
    return ''
  }
}
