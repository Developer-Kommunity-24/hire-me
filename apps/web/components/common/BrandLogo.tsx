'use client'

import React from 'react'
import Link from 'next/link'
import { cn } from '@/lib/utils'

export interface BrandLogoProps {
  href?: string
  className?: string
  size?: 'sm' | 'default' | 'lg'
}

const SIZE_CLASSES: Record<
  NonNullable<BrandLogoProps['size']>,
  { name: string; byline: string }
> = {
  sm: { name: 'text-lg', byline: 'text-[11px]' },
  default: { name: 'text-xl', byline: 'text-xs' },
  lg: { name: 'text-2xl', byline: 'text-sm' },
}

export function BrandLogo({ href = '/', className, size = 'default' }: BrandLogoProps) {
  const sizes = SIZE_CLASSES[size]

  return (
    <Link
      href={href}
      className={cn(
        'flex items-baseline gap-1.5 group cursor-pointer outline-none select-none shrink-0 whitespace-nowrap transition-opacity hover:opacity-90',
        className,
      )}
      aria-label="Hire Me by DK24 home"
    >
      <span className={cn('font-extrabold tracking-tight text-text-main', sizes.name)}>
        Hire Me<span className="text-brand">.</span>
      </span>
      <span className={cn('font-semibold text-text-muted', sizes.byline)}>
        by <span className="font-extrabold text-brand">DK24</span>
      </span>
    </Link>
  )
}

export default BrandLogo
