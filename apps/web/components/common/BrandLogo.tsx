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
  { name: string; byline: string; mark: string }
> = {
  sm: { name: 'text-lg', byline: 'text-[11px]', mark: 'h-2.5' },
  default: { name: 'text-xl', byline: 'text-xs', mark: 'h-[11px]' },
  lg: { name: 'text-2xl', byline: 'text-sm', mark: 'h-3' },
}

export function BrandLogo({ href = '/', className, size = 'default' }: BrandLogoProps) {
  const sizes = SIZE_CLASSES[size]

  return (
    <Link
      href={href}
      className={cn(
        'flex items-center group cursor-pointer outline-none select-none shrink-0 whitespace-nowrap transition-opacity hover:opacity-90',
        className,
      )}
      aria-label="Hire Me by DK24 home"
    >
      <span className={cn('font-extrabold leading-none tracking-tight text-text-main', sizes.name)}>
        Hire Me<span className="-ml-[0.04em] text-brand">.</span>
        <span className={cn('ml-1.5 font-semibold tracking-normal text-text-muted', sizes.byline)}>
          by {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/dk24-logo.png"
            alt="DK24"
            className={cn('ml-1 inline-block w-auto align-baseline', sizes.mark)}
          />
        </span>
      </span>
    </Link>
  )
}

export default BrandLogo
