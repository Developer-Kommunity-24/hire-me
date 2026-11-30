'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { HeroVisual, type HeroPreviewRole } from './HeroVisual'
import { Reveal } from './Reveal'

export function HeroSection() {
  const [hoveredRole, setHoveredRole] = useState<HeroPreviewRole | null>(null)

  return (
    <section className="bg-white px-4 py-12 sm:px-6 sm:py-16 lg:py-20">
      <div className="mx-auto grid w-full max-w-[1280px] items-center gap-12 md:px-4 lg:grid-cols-[0.92fr_1.08fr] lg:gap-10">
        <Reveal>
          <div className="flex flex-col items-start">
            <h1 className="mt-2 text-4xl font-extrabold leading-[1.06] tracking-tight text-text-main text-balance sm:text-5xl lg:text-[56px]">
              Get hired for <span className="block text-brand">what you build.</span>
            </h1>

            <p className="mt-5 max-w-lg text-base leading-relaxed text-text-muted sm:text-lg">
              Connect with teams hiring across the DK24 network. Show your skills, get verified, and
              track every application.
            </p>

            <div
              id="who-its-for"
              className="scroll-mt-24 mt-9 grid w-full max-w-lg grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6"
            >
              <div
                onMouseEnter={() => setHoveredRole('student')}
                onMouseLeave={() => setHoveredRole(null)}
                onFocus={() => setHoveredRole('student')}
                onBlur={() => setHoveredRole(null)}
                className={cn(
                  'group flex flex-col items-start rounded-2xl border p-4 transition-all duration-200',
                  hoveredRole === 'student'
                    ? 'border-emerald-200 bg-brand-light/40 shadow-xs'
                    : 'border-transparent hover:border-emerald-200 hover:bg-brand-light/30',
                )}
              >
                <h2 className="text-xl font-bold tracking-tight text-text-main">
                  I&apos;m a Student
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-text-muted">
                  Get the opportunity that boosts your early career.
                </p>
                <Link
                  href="/login"
                  className="mt-3.5 inline-flex items-center gap-1.5 text-sm font-bold text-text-main transition-colors group-hover:text-brand-dark"
                >
                  <span>Get Started</span>
                  <ArrowUpRight
                    aria-hidden="true"
                    className="size-4 shrink-0 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                  />
                </Link>
              </div>

              <div
                onMouseEnter={() => setHoveredRole('recruiter')}
                onMouseLeave={() => setHoveredRole(null)}
                onFocus={() => setHoveredRole('recruiter')}
                onBlur={() => setHoveredRole(null)}
                className={cn(
                  'group flex flex-col items-start rounded-2xl border p-4 transition-all duration-200',
                  hoveredRole === 'recruiter'
                    ? 'border-purple-200 bg-recruiter-light/50 shadow-xs'
                    : 'border-transparent hover:border-purple-200 hover:bg-recruiter-light/40',
                )}
              >
                <h2 className="text-xl font-bold tracking-tight text-text-main">
                  I&apos;m a Recruiter
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-text-muted">
                  Find verified, early-career talent in minutes.
                </p>
                <Link
                  href="/login"
                  className="mt-3.5 inline-flex items-center gap-1.5 text-sm font-bold text-text-main transition-colors group-hover:text-recruiter-dark"
                >
                  <span>Get Started</span>
                  <ArrowUpRight
                    aria-hidden="true"
                    className="size-4 shrink-0 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                  />
                </Link>
              </div>
            </div>
          </div>
        </Reveal>

        <Reveal delay={0.1}>
          <HeroVisual forcedRole={hoveredRole} />
        </Reveal>
      </div>
    </section>
  )
}

export default HeroSection
