import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import {
  ArrowRight,
  Bell,
  Briefcase,
  Check,
  FileSpreadsheet,
  GraduationCap,
  IdCard,
  Radar,
  Route,
  Search,
  ShieldCheck,
} from 'lucide-react'
import BrandLogo from '@/components/common/BrandLogo'
import Button from '@/components/common/Button'
import Dk24VerifiedBadge from '@/components/common/Dk24VerifiedBadge'
import { buildSocialMetadata, SITE_DESCRIPTION, SITE_TITLE } from '@/lib/site-metadata'
import { HeroSection } from './HeroSection'
import { Reveal } from './Reveal'

export const metadata: Metadata = {
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  ...buildSocialMetadata(),
}

const NAV_LINKS: { href: string; label: string; external?: boolean }[] = [
  { href: '#how-it-works', label: 'How it works' },
  { href: '#verified', label: 'Verification' },
  { href: '#features', label: 'Features' },
  { href: 'https://dk24.org/about', label: 'About Us', external: true },
]

const STEPS = [
  { title: 'Sign in', body: 'Continue with Google and choose your role.' },
  { title: 'Set up your profile', body: 'Add your skills, projects or company details.' },
  { title: 'Get verified', body: 'Submit your USN for DK24 verification.' },
  { title: 'Apply or hire', body: 'Keep applications and hiring updates in one place.' },
]

const FEATURES = [
  {
    icon: Search,
    title: 'Find the right roles',
    body: 'Filter jobs by role type and work model.',
  },
  {
    icon: IdCard,
    title: 'Show what you can do',
    body: 'Bring your skills, projects and experience together.',
  },
  {
    icon: Route,
    title: 'Track applications',
    body: 'See each application’s progress at a glance.',
  },
  {
    icon: Radar,
    title: 'Find verified talent',
    body: 'Search by skills, graduation year and DK24 status.',
  },
  {
    icon: Bell,
    title: 'Get useful updates',
    body: 'Stay up to date on roles and application changes.',
  },
  {
    icon: FileSpreadsheet,
    title: 'Manage club members',
    body: 'Add members individually or import a CSV.',
  },
] as const

function SectionHeading({ title, description }: { title: ReactNode; description?: string }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <h2 className="text-3xl font-bold leading-tight tracking-tight text-text-main text-balance sm:text-4xl">
        {title}
      </h2>
      {description && (
        <p className="mt-4 text-base leading-relaxed text-text-muted sm:text-lg">{description}</p>
      )}
    </div>
  )
}

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-card text-text-main">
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
                <Link href="/login">Log in</Link>
              </Button>
            </div>
            <Button asChild>
              <Link href="/login">
                Get started
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </nav>
      </header>

      <main className="flex-1">
        <HeroSection />

        <section id="how-it-works" className="scroll-mt-20 px-6 py-16 sm:py-20">
          <div className="mx-auto w-full max-w-[1200px]">
            <Reveal>
              <SectionHeading
                title="A clear path from sign-in to opportunity"
                description="Get set up, get verified and manage the next steps in one place."
              />
            </Reveal>
            <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((step, index) => (
                <li key={step.title}>
                  <Reveal className="h-full" delay={index * 0.08}>
                    <div className="h-full rounded-xl border border-border-subtle bg-card p-6 transition-colors duration-300 hover:border-brand/50">
                      <span className="flex size-9 items-center justify-center rounded-full bg-brand-light text-sm font-semibold text-brand-dark">
                        {index + 1}
                      </span>
                      <h3 className="mt-5 font-semibold">{step.title}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-text-muted">{step.body}</p>
                    </div>
                  </Reveal>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="verified" className="scroll-mt-20 bg-white px-6 py-16 sm:py-20">
          <div className="mx-auto grid w-full max-w-[1000px] items-center gap-10 md:grid-cols-2">
            <Reveal>
              <h2 className="text-3xl font-bold leading-tight tracking-tight text-text-main text-balance sm:text-4xl">
                Verification that means something
              </h2>
              <p className="mt-4 leading-relaxed text-text-muted">
                DK24 status is matched against club membership, helping recruiters recognize
                community members.
              </p>
              <ul className="mt-6 space-y-3">
                {[
                  'Submit your USN for a membership match.',
                  'Unmatched requests can be reviewed by an admin.',
                  'Your verified badge appears on your profile.',
                ].map((point) => (
                  <li key={point} className="flex gap-3 text-sm leading-relaxed">
                    <ShieldCheck
                      className="mt-0.5 size-5 shrink-0 text-brand-dark"
                      aria-hidden="true"
                    />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </Reveal>

            <Reveal delay={0.1}>
              <div className="rounded-xl border border-border-subtle bg-card p-6 transition-colors duration-300 hover:border-brand/50 sm:p-8">
                <div className="flex items-center justify-between gap-4 border-b border-border-subtle pb-5">
                  <h3 className="font-semibold">Your verification</h3>
                  <Dk24VerifiedBadge size="md" />
                </div>
                <ol className="mt-5 space-y-5">
                  {['USN submitted', 'Matched to club membership', 'DK24 Verified badge added'].map(
                    (step) => (
                      <li key={step} className="flex items-center gap-3">
                        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brand-light text-brand-dark">
                          <Check className="size-4" strokeWidth={2.5} aria-hidden="true" />
                        </span>
                        <span className="text-sm font-medium">{step}</span>
                      </li>
                    ),
                  )}
                </ol>
              </div>
            </Reveal>
          </div>
        </section>

        <section id="features" className="scroll-mt-20 px-6 py-16 sm:py-20">
          <div className="mx-auto w-full max-w-[1200px]">
            <Reveal>
              <SectionHeading
                title="The essentials, all in one place"
                description="Useful tools for finding work, hiring and keeping things moving."
              />
            </Reveal>
            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((feature, index) => {
                const Icon = feature.icon
                return (
                  <Reveal key={feature.title} className="h-full" delay={(index % 3) * 0.08}>
                    <article className="h-full rounded-xl border border-border-subtle bg-card p-6 transition-colors duration-300 hover:border-brand/50">
                      <span className="flex size-10 items-center justify-center rounded-lg bg-brand-light text-brand-dark">
                        <Icon className="size-5" aria-hidden="true" />
                      </span>
                      <h3 className="mt-4 font-semibold">{feature.title}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-text-muted">{feature.body}</p>
                    </article>
                  </Reveal>
                )
              })}
            </div>
          </div>
        </section>

        <section className="bg-white px-6 py-16 sm:py-20">
          <div className="mx-auto grid w-full max-w-[1000px] gap-8 md:grid-cols-[1.1fr_0.9fr] md:items-center">
            <Reveal>
              <h2 className="text-3xl font-bold leading-tight tracking-tight text-text-main text-balance sm:text-4xl">
                The community behind Hire Me
              </h2>
              <p className="mt-4 leading-relaxed text-text-muted">
                DK24 is a consortium connecting college tech communities across Mangaluru. It helps
                students share knowledge, collaborate across campuses and build real projects
                together.
              </p>
              <a
                href="https://dk24.org/about"
                target="_blank"
                rel="noreferrer"
                className="mt-5 inline-flex items-center gap-2 font-semibold text-brand-dark hover:underline"
              >
                About Us
                <ArrowRight className="size-4" aria-hidden="true" />
              </a>
            </Reveal>
            <ul className="grid gap-3 sm:grid-cols-3 md:grid-cols-1">
              {['Collaboration', 'Learning in public', 'Building real solutions'].map(
                (value, index) => (
                  <li key={value}>
                    <Reveal delay={index * 0.08}>
                      <div className="rounded-lg border border-border-subtle bg-card px-5 py-4 font-medium">
                        {value}
                      </div>
                    </Reveal>
                  </li>
                ),
              )}
            </ul>
          </div>
        </section>
        <br></br>
        <section className="px-6 pb-16 sm:pb-20">
          <Reveal>
            <div className="mx-auto w-full max-w-[1200px] rounded-xl bg-[#5edb92] px-6 py-12 text-center sm:px-10 sm:py-16">
              <h2 className="text-3xl font-bold leading-tight tracking-tight text-text-main text-balance sm:text-4xl">
                Your next opportunity starts here.
              </h2>
              <p className="mt-3 text-text-main/80">Join the DK24 community on Hire Me.</p>
              <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
                <Button asChild size="lg">
                  <Link href="/login">
                    <GraduationCap aria-hidden="true" />
                    Join as a student
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline">
                  <Link href="/login">
                    <Briefcase aria-hidden="true" className="text-recruiter" />
                    Start hiring
                  </Link>
                </Button>
              </div>
            </div>
          </Reveal>
        </section>
      </main>

      <footer className="border-t border-border-subtle bg-white">
        <Reveal>
          <div className="mx-auto flex w-full max-w-[1280px] flex-col items-center justify-between gap-6 px-4 py-8 sm:flex-row sm:items-center sm:px-6 md:px-10">
            <div className="flex flex-col items-center gap-2 text-center sm:items-start sm:text-left">
              <BrandLogo size="lg" />
              <p className="text-xs leading-relaxed text-text-muted">
                The hiring platform for the DK24 community.
              </p>
            </div>

            <div className="flex flex-col items-center gap-2 text-center sm:items-end sm:text-right">
              <div className="flex h-14 items-center justify-center overflow-hidden sm:justify-end">
                <Image
                  src="/consortium.png"
                  alt="DK24 Consortium"
                  width={866}
                  height={288}
                  className="h-14 w-auto object-contain"
                />
              </div>
              <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs leading-relaxed text-text-muted sm:justify-end">
                <Link href="/privacy" className="font-medium hover:text-text-main hover:underline">
                  Privacy Policy
                </Link>
                <span aria-hidden="true">·</span>
                <p>© 2026 Hire Me by DK24</p>
              </div>
            </div>
          </div>
        </Reveal>
      </footer>
    </div>
  )
}
