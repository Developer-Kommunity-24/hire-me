'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'

export const GITHUB_STRIP_PATTERN = /^(?:https?:\/\/)?(?:www\.)?github\.com\//i
export const LINKEDIN_STRIP_PATTERN = /^(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\//i

export interface PrefixedUrlInputProps {
  id?: string
  name?: string
  value: string
  onChange: (fullUrl: string) => void
  onBlur?: () => void
  /** Canonical URL prefix persisted to the form/API, e.g. `https://github.com/`. */
  prefix: string
  /** Shorter label shown in the input addon, defaults to `prefix`. */
  displayPrefix?: string
  /** Optional regex stripped when users paste a full URL. */
  stripPattern?: RegExp
  placeholder?: string
  disabled?: boolean
  className?: string
  'aria-invalid'?: boolean
}

function extractHandle(raw: string, prefix: string, stripPattern?: RegExp): string {
  let cleaned = raw.trim()
  if (!cleaned) return ''

  if (stripPattern) {
    cleaned = cleaned.replace(stripPattern, '')
  } else if (cleaned.toLowerCase().startsWith(prefix.toLowerCase())) {
    cleaned = cleaned.slice(prefix.length)
  }

  return cleaned.replace(/^[@/]+/, '').replace(/\/+$/, '')
}

export function PrefixedUrlInput({
  id,
  name,
  value,
  onChange,
  onBlur,
  prefix,
  displayPrefix,
  stripPattern,
  placeholder = 'username',
  disabled = false,
  className,
  'aria-invalid': ariaInvalid,
}: PrefixedUrlInputProps) {
  const handle = React.useMemo(
    () => extractHandle(value, prefix, stripPattern),
    [value, prefix, stripPattern],
  )

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextHandle = extractHandle(e.target.value, prefix, stripPattern)
    onChange(nextHandle ? `${prefix}${nextHandle}` : '')
  }

  return (
    <div
      aria-invalid={ariaInvalid}
      className={cn(
        'flex h-9 w-full min-w-0 items-center overflow-hidden rounded-md border border-input bg-transparent shadow-xs transition-[color,box-shadow]',
        'focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50',
        'aria-invalid:border-destructive aria-invalid:ring-destructive/20',
        disabled && 'pointer-events-none cursor-not-allowed opacity-50',
        className,
      )}
    >
      <span className="flex h-full shrink-0 items-center border-r border-input bg-slate-50 px-2.5 text-xs font-medium text-text-muted select-none">
        {displayPrefix ?? prefix}
      </span>
      <input
        id={id}
        name={name}
        type="text"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        disabled={disabled}
        value={handle}
        onChange={handleChange}
        onBlur={onBlur}
        placeholder={placeholder}
        aria-invalid={ariaInvalid}
        className="h-full w-full min-w-0 bg-transparent px-2.5 py-1 text-base outline-none placeholder:text-muted-foreground md:text-sm"
      />
    </div>
  )
}
