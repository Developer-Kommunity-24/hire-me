'use client'

import { ArrowRight } from 'lucide-react'
import Link from 'next/link'
import Button from '@/components/common/Button'
import BrandLogo from '@/components/common/BrandLogo'
import { useAuth } from '@/lib/hooks/use-auth'

const NAV_LINKS: { href: string; label: string; external?: boolean }[] = [
  { href: '#how-it-works', label: 'How it works' },
  { href: '#verified', label: 'Verification' },
  { href: '#features', label: 'Features' },
  { href: 'https://dk24.org/about', label: 'About Us', external: true },
]

export default function LandingHeader() {
  const { user, isLoading } = useAuth()
  const hasDestination = !isLoading && Boolean(user?.dashboardUrl)
  const destination = hasDestination && user ? user.dashboardUrl! : '/login'
  const isIncomplete = hasDestination && user?.hasAccount === false
  const secondaryLabel = hasDestination
    ? isIncomplete
      ? 'Complete profile'
      : 'Dashboard'
    : 'Log in'
  const primaryLabel = hasDestination
    ? isIncomplete
      ? 'Continue setup'
      : 'Open dashboard'
    : 'Get started'

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border-subtle bg-card">
      <nav
        aria-label="Primary"
        className="mx-auto flex w-full max-w-[1280px] items-center justify-between gap-3 px-4 py-4 sm:px-6 md:px-10"
      >
        <BrandLogo />

        <ul className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((link) => (
            <li key={link.href}>
              {link.external ? (
                <a
                  href={link.href}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-md px-3 py-2 text-sm font-medium text-text-muted transition-colors hover:bg-bg-page hover:text-text-main"
                >
                  {link.label}
                </a>
              ) : (
                <a
                  href={link.href}
                  className="rounded-md px-3 py-2 text-sm font-medium text-text-muted transition-colors hover:bg-bg-page hover:text-text-main"
                >
                  {link.label}
                </a>
              )}
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2 sm:gap-3">
          <div className="hidden sm:block">
            <Button asChild variant="ghost">
              <Link href={destination}>{secondaryLabel}</Link>
            </Button>
          </div>
          <Button asChild>
            <Link href={destination}>
              {primaryLabel}
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </nav>
    </header>
  )
}
