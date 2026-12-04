import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, Mail, ShieldCheck } from 'lucide-react'
import BrandLogo from '@/components/common/BrandLogo'
import Button from '@/components/common/Button'
import { buildSocialMetadata } from '@/lib/site-metadata'

const PAGE_TITLE = 'Privacy Policy — Hire Me by DK24'
const PAGE_DESCRIPTION =
  'Learn how Hire Me by DK24 collects, uses, stores, and protects your personal information across student profiles, DK24 verification, and recruiter hiring workflows.'

export const metadata: Metadata = {
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  ...buildSocialMetadata({
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    url: '/privacy',
  }),
}

const CONTACT_EMAIL = 'dk24consortium@gmail.com'
const LAST_UPDATED = 'December 4, 2026'

interface PolicySection {
  id: string
  title: string
  paragraphs?: string[]
  bullets?: { label: string; text: string }[]
}

const POLICY_SECTIONS: PolicySection[] = [
  {
    id: 'overview',
    title: '1. Overview & Who We Are',
    paragraphs: [
      'Hire Me by DK24 ("Hire Me", "we", "our", or "us") is a hiring and talent-discovery platform built for the DK24 Consortium, connecting college tech communities across Mangaluru with hiring teams and recruiters.',
      'This Privacy Policy explains what information we collect when you visit or use Hire Me, how we use and share that information, and the choices you have regarding your data.',
    ],
  },
  {
    id: 'information-we-collect',
    title: '2. Information We Collect',
    paragraphs: [
      'We collect only the information needed to operate the platform and deliver its features:',
    ],
    bullets: [
      {
        label: 'Account & Sign-In Details',
        text: 'When you sign in with Google, we receive your name, email address, and authentication identifier through our authentication provider, along with the account role you select (such as Student or Recruiter).',
      },
      {
        label: 'Student Profile & Portfolio Information',
        text: 'Information you provide during onboarding or profile editing, including your headline, bio, college/school, degree, specialization, graduation year, GPA, skills, work experience, projects, achievements, phone number (optional), open-to-work status, and external links (such as GitHub, LinkedIn, portfolio, and resume URLs).',
      },
      {
        label: 'DK24 Verification & Club Membership Records',
        text: 'When you request DK24 verification, we collect your University Seat Number (USN) and optional club selection. Authorized club administrators also upload and maintain club member rosters (name, USN, email, and club role) to match and verify community membership.',
      },
      {
        label: 'Recruiter & Hiring Information',
        text: 'For recruiters, we collect your company name, work email address, company website URL, headquarters location, job postings, and application activity.',
      },
      {
        label: 'Applications & Notifications',
        text: 'Records of job applications you submit, status updates from recruiters, and in-app notifications generated for application changes or verification outcomes.',
      },
      {
        label: 'Essential Cookies & Local Device Storage',
        text: 'We use strictly necessary HTTP-only session cookies to keep you signed in securely, and browser local storage on your device to temporarily save in-progress onboarding form drafts.',
      },
    ],
  },
  {
    id: 'how-we-use',
    title: '3. How We Use Your Information',
    bullets: [
      {
        label: 'Provide & Operate Hire Me',
        text: 'Authenticate your account, build and display student or recruiter profiles, publish job postings, and process job applications.',
      },
      {
        label: 'Verify DK24 Membership',
        text: 'Match submitted USNs against active club rosters, issue or revoke DK24 Verified badges, and allow administrators to review unmatched verification requests.',
      },
      {
        label: 'Enable Talent Discovery',
        text: 'Help verified recruiters search and evaluate candidates by skills, graduation year, open-to-work availability, and DK24 verification status.',
      },
      {
        label: 'Service Updates & Security',
        text: 'Deliver in-app notifications, respond to support inquiries, prevent unauthorized access or abuse, and maintain the reliability of our web app and API.',
      },
    ],
  },
  {
    id: 'sharing',
    title: '4. How Information Is Shared',
    paragraphs: [
      'We do not sell your personal information or share it with third-party advertisers. Information is shared only in the following circumstances:',
    ],
    bullets: [
      {
        label: 'Recruiters & Hiring Teams',
        text: 'When you create a student profile or apply to a job posting, your profile details, projects, skills, verification badge, and application status are visible to recruiters using the platform.',
      },
      {
        label: 'DK24 Club & Platform Administrators',
        text: 'Authorized club admins and super admins can view verification requests and membership records needed to validate DK24 community status and manage platform safety.',
      },
      {
        label: 'Infrastructure & Service Providers',
        text: 'We rely on trusted infrastructure providers to run Hire Me, including Google (OAuth sign-in), Neon (PostgreSQL database and authentication), and Cloudflare (application hosting and API delivery). These providers process data only to deliver the service on our behalf.',
      },
      {
        label: 'Legal Compliance',
        text: 'We may disclose information if required to do so by applicable law, regulation, or valid legal process, or to protect the rights and safety of our users and community.',
      },
    ],
  },
  {
    id: 'cookies',
    title: '5. Cookies & Local Storage',
    paragraphs: [
      'Hire Me uses essential, HTTP-only authentication cookies managed by Neon Auth to maintain your login session and protect against unauthorized requests. We do not use third-party advertising or cross-site tracking cookies.',
      'During multi-step onboarding, your browser stores a temporary draft of your form inputs in localStorage on your device so you do not lose progress if you refresh. That draft is cleared once onboarding is submitted.',
    ],
  },
  {
    id: 'retention-and-rights',
    title: '6. Data Retention & Your Choices',
    paragraphs: [
      'We retain your account and profile data for as long as your account remains active or as needed to operate the platform and preserve application and verification integrity.',
    ],
    bullets: [
      {
        label: 'Access & Updates',
        text: 'You can review and update your student or recruiter profile information at any time from your dashboard.',
      },
      {
        label: 'Account Deletion & Data Requests',
        text: `You may request deletion of your account, removal of your profile data, or clarification about your stored information by emailing us at ${CONTACT_EMAIL}.`,
      },
      {
        label: 'Google Sign-In Revocation',
        text: 'You can also revoke Hire Me’s sign-in access at any time from your Google Account security settings.',
      },
    ],
  },
  {
    id: 'security',
    title: '7. Data Security',
    paragraphs: [
      'We implement technical and organizational safeguards designed to protect your information, including HTTPS encryption in transit, HTTP-only session cookies, strict HTTP security headers, input validation, and role-based access controls across student, recruiter, and admin routes.',
      'No online service can guarantee absolute security, so we encourage you to keep your Google account secure and notify us promptly if you suspect unauthorized activity.',
    ],
  },
  {
    id: 'changes',
    title: '8. Changes to This Policy',
    paragraphs: [
      'We may update this Privacy Policy from time to time as Hire Me evolves. When we make updates, we will revise the "Last updated" date at the top of this page.',
    ],
  },
]

export default function PrivacyPolicyPage() {
  return (
    <div className="flex min-h-screen flex-col bg-page text-text-main">
      <header className="sticky top-0 z-50 w-full border-b border-border-subtle bg-card">
        <nav
          aria-label="Primary"
          className="mx-auto flex w-full max-w-[1280px] items-center justify-between gap-3 px-4 py-4 sm:px-6 md:px-10"
        >
          <BrandLogo />

          <div className="flex items-center gap-2 sm:gap-3">
            <Button asChild variant="ghost">
              <Link href="/">
                <ArrowLeft aria-hidden="true" />
                <span className="hidden sm:inline">Back to home</span>
                <span className="sm:hidden">Home</span>
              </Link>
            </Button>
            <Button asChild>
              <Link href="/login">
                Get started
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </nav>
      </header>

      <main className="flex-1 px-4 py-10 sm:px-6 sm:py-14">
        <div className="mx-auto w-full max-w-4xl">
          <div className="rounded-2xl border border-border-subtle bg-card p-6 shadow-2xs sm:p-10">
            <div className="border-b border-border-subtle pb-6 sm:pb-8">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-light px-3 py-1 text-xs font-semibold text-brand-dark">
                <ShieldCheck className="size-3.5" aria-hidden="true" />
                Legal &amp; Privacy
              </span>
              <h1 className="mt-4 text-3xl font-bold tracking-tight text-text-main sm:text-4xl">
                Privacy Policy
              </h1>
              <p className="mt-2 text-sm text-text-muted">Last updated: {LAST_UPDATED}</p>
              <p className="mt-4 text-sm leading-relaxed text-text-muted sm:text-base">
                Your privacy matters to us. This policy describes how{' '}
                <strong className="font-semibold text-text-main">Hire Me by DK24</strong> handles
                personal data for students, recruiters, and club administrators across the platform.
              </p>
            </div>

            <nav
              aria-label="Privacy policy sections"
              className="mt-6 rounded-xl bg-page p-4 sm:p-5"
            >
              <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                Contents
              </p>
              <ul className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                {POLICY_SECTIONS.map((section) => (
                  <li key={section.id}>
                    <a
                      href={`#${section.id}`}
                      className="font-medium text-text-main transition-colors hover:text-brand-dark hover:underline"
                    >
                      {section.title}
                    </a>
                  </li>
                ))}
                <li>
                  <a
                    href="#contact"
                    className="font-medium text-text-main transition-colors hover:text-brand-dark hover:underline"
                  >
                    9. Contact Us
                  </a>
                </li>
              </ul>
            </nav>

            <div className="mt-8 space-y-8">
              {POLICY_SECTIONS.map((section) => (
                <section key={section.id} id={section.id} className="scroll-mt-24">
                  <h2 className="text-xl font-bold tracking-tight text-text-main">
                    {section.title}
                  </h2>
                  {section.paragraphs?.map((paragraph) => (
                    <p
                      key={paragraph}
                      className="mt-3 text-sm leading-relaxed text-text-muted sm:text-base"
                    >
                      {paragraph}
                    </p>
                  ))}
                  {section.bullets && (
                    <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-text-muted sm:text-base">
                      {section.bullets.map((bullet) => (
                        <li key={bullet.label} className="flex gap-2.5">
                          <span
                            aria-hidden="true"
                            className="mt-2 size-1.5 shrink-0 rounded-full bg-brand"
                          />
                          <span>
                            <strong className="font-semibold text-text-main">
                              {bullet.label}:
                            </strong>{' '}
                            {bullet.text}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              ))}

              <section id="contact" className="scroll-mt-24 border-t border-border-subtle pt-8">
                <h2 className="text-xl font-bold tracking-tight text-text-main">9. Contact Us</h2>
                <p className="mt-3 text-sm leading-relaxed text-text-muted sm:text-base">
                  If you have questions about this Privacy Policy, your DK24 verification data, or
                  would like to request access to or deletion of your account data, please reach out
                  to the DK24 team:
                </p>
                <div className="mt-4 flex flex-col gap-3 rounded-xl border border-border-subtle bg-page p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-light text-brand-dark">
                      <Mail className="size-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                        DK24 Consortium
                      </p>
                      <a
                        href={`mailto:${CONTACT_EMAIL}`}
                        className="text-sm font-semibold text-text-main hover:text-brand-dark hover:underline"
                      >
                        {CONTACT_EMAIL}
                      </a>
                    </div>
                  </div>
                  <a
                    href="https://dk24.org/about"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-dark hover:underline"
                  >
                    About DK24
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </a>
                </div>
              </section>
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t border-border-subtle bg-white">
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
              <Link href="/" className="font-medium hover:text-text-main hover:underline">
                Home
              </Link>
              <span aria-hidden="true">·</span>
              <Link href="/privacy" className="font-medium hover:text-text-main hover:underline">
                Privacy Policy
              </Link>
              <span aria-hidden="true">·</span>
              <p>© 2026 Hire Me by DK24</p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
