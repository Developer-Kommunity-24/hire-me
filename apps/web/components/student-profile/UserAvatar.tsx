'use client'

import React, { useMemo, useState } from 'react'
import { cn, getInitials as baseGetInitials } from '@/lib/utils'
import type { UserAvatarProps } from './types'

export function getInitials(name?: string): string {
  return baseGetInitials(name, 'U')
}

function hashString(str: string): number {
  let hash = 5381
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 33) ^ str.charCodeAt(i)
  }
  return Math.abs(hash)
}

const PASTEL_BG_COLORS = [
  'b6e3f4', // sky
  'c0aede', // lavender
  'd1d4f9', // periwinkle
  'ffd5dc', // pink
  'ffdfbf', // peach
  'd8f3dc', // mint
  'fed7aa', // amber
  'e2e8f0', // slate
]

const FALLBACK_COLORS = [
  '#0284c7', // Sky
  '#7c3aed', // Violet
  '#4f46e5', // Indigo
  '#db2777', // Pink
  '#ea580c', // Orange
  '#16a34a', // Green
  '#d97706', // Amber
  '#475569', // Slate
]

/**
 * Generates a deterministic, gender-neutral avatar URL from a unique seed (email, userId, or name)
 * using DiceBear's gender-neutral Bottts style with pastel backgrounds.
 */
export function getGenderNeutralAvatarUrl(seed: string): string {
  const cleanSeed = encodeURIComponent(seed.trim().toLowerCase())
  return `https://api.dicebear.com/9.x/bottts-neutral/svg?seed=${cleanSeed}&backgroundColor=${PASTEL_BG_COLORS.join(',')}`
}

export function UserAvatar({
  name,
  photoUrl,
  userId,
  email,
  size = '96',
  className = '',
  round = true,
}: UserAvatarProps) {
  const [hasError, setHasError] = useState(false)
  const isRound = round === true || round === 'true'
  const numericSize = parseFloat(String(size)) || 96
  const initials = getInitials(name)
  const sizePx = `${numericSize}px`

  const identifier = useMemo(
    () => (email?.trim() || userId?.trim() || name?.trim() || 'User').toLowerCase(),
    [email, userId, name],
  )

  const resolvedSrc = useMemo(() => {
    const trimmed = photoUrl?.trim()
    if (trimmed && (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('/'))) {
      return trimmed
    }
    return getGenderNeutralAvatarUrl(identifier)
  }, [photoUrl, identifier])

  const colorIndex = useMemo(() => hashString(identifier) % FALLBACK_COLORS.length, [identifier])
  const fallbackBg = FALLBACK_COLORS[colorIndex]

  return (
    <div
      className={cn(
        'sb-avatar relative flex shrink-0 items-center justify-center overflow-hidden select-none shadow-xs transition-transform',
        isRound ? 'rounded-full' : 'rounded-xl',
        className,
      )}
      style={{
        width: sizePx,
        height: sizePx,
        backgroundColor: fallbackBg,
      }}
      aria-label={name || 'User Avatar'}
    >
      {!hasError && resolvedSrc ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={resolvedSrc}
          alt={name || 'User Avatar'}
          className="aspect-square h-full w-full object-cover"
          onError={() => setHasError(true)}
        />
      ) : null}
      <span
        className={cn(
          'font-bold text-white select-none',
          !hasError && resolvedSrc ? 'sr-only' : 'flex items-center justify-center w-full h-full',
        )}
        style={{
          fontSize: `${Math.max(12, Math.round(numericSize * 0.38))}px`,
        }}
      >
        {initials}
      </span>
    </div>
  )
}

export default UserAvatar
