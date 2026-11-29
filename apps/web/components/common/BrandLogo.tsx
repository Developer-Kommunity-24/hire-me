'use client'

import React from 'react'
import Link from 'next/link'
import { cn } from '@/lib/utils'

export interface BrandLogoProps {
  href?: string
  className?: string
  size?: 'sm' | 'default' | 'lg'
}

const SIZE_CLASSES: Record<NonNullable<BrandLogoProps['size']>, string> = {
  sm: 'h-10 w-auto',
  default: 'h-12 w-auto',
  lg: 'h-15 w-auto',
}

export function BrandLogo({ href = '/', className, size = 'default' }: BrandLogoProps) {
  return (
    <Link
      href={href}
      className={cn(
        'flex items-center group cursor-pointer outline-none select-none shrink-0 transition-opacity hover:opacity-90',
        className,
      )}
      aria-label="Hire Me home"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/hireme.webp" alt="Hire Me" className={cn('object-contain', SIZE_CLASSES[size])} />
    </Link>
  )
}

export default BrandLogo
