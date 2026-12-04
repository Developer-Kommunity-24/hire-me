'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import {
  ArrowRight,
  Bell,
  Bookmark,
  Briefcase,
  Building2,
  CheckCircle2,
  Clock,
  FileText,
  GraduationCap,
  Home,
  LayoutDashboard,
  MousePointer2,
  Search,
  User,
  Users,
} from 'lucide-react'
import { Dk24VerifiedIcon } from '@/components/common/Dk24VerifiedBadge'
import { cn } from '@/lib/utils'

export type HeroPreviewRole = 'student' | 'recruiter'

interface HeroVisualProps {
  forcedRole?: HeroPreviewRole | null
}

const STUDENT_NAV = [
  { label: 'Home', icon: Home, active: true },
  { label: 'Jobs', icon: Briefcase, active: false },
  { label: 'Applications', icon: FileText, active: false },
  { label: 'Profile', icon: User, active: false },
] as const

const RECRUITER_NAV = [
  { label: 'Dashboard', icon: LayoutDashboard, active: true },
  { label: 'Job Postings', icon: Briefcase, active: false },
  { label: 'Candidates', icon: Users, active: false },
] as const

const APPLICATION_PROGRESS = [
  { label: 'Applied', count: 4 },
  { label: 'Under Review', count: 2 },
  { label: 'Interview', count: 1 },
  { label: 'Offer', count: 0 },
] as const

const PROFILE_SKILLS = ['React', 'Node.js', 'TypeScript', 'PostgreSQL', 'Figma'] as const

const RECOMMENDED_JOBS = [
  {
    initial: 'A',
    badgeClass: 'bg-brand-light text-brand-dark',
    title: 'Frontend Developer Intern',
    company: 'Acme Labs',
    tags: ['Internship', 'Remote'],
    deadline: 'Apply by 15 Dec',
  },
  {
    initial: 'B',
    badgeClass: 'bg-blue-50 text-blue-600',
    title: 'Full Stack Intern',
    company: 'ByteWorks',
    tags: ['Internship', 'Hybrid'],
    deadline: 'Apply by 20 Dec',
  },
  {
    initial: 'N',
    badgeClass: 'bg-purple-50 text-purple-600',
    title: 'Developer Intern',
    company: 'Nimbus Tech',
    tags: ['Internship', 'On-site'],
    deadline: 'Apply by 18 Dec',
  },
] as const

const PIPELINE_TABS = [
  { id: 'applied', label: 'Applied', count: 0 },
  { id: 'under_review', label: 'Under Review', count: 1 },
  { id: 'shortlisted', label: 'Shortlisted', count: 0 },
  { id: 'accepted', label: 'Accepted', count: 1 },
  { id: 'rejected', label: 'Rejected', count: 0 },
] as const

type DemoTarget = 'bookmark' | 'progress' | 'recruiter-tab' | 'pipeline-accepted' | 'student-tab'

interface DemoStep {
  target: DemoTarget
  role: HeroPreviewRole
  click: boolean
  holdMs: number
}

const INITIAL_STEP: DemoStep = {
  target: 'bookmark',
  role: 'student',
  click: true,
  holdMs: 1800,
}

const DEMO_SEQUENCE: readonly DemoStep[] = [
  INITIAL_STEP,
  { target: 'progress', role: 'student', click: false, holdMs: 1500 },
  { target: 'recruiter-tab', role: 'student', click: true, holdMs: 1800 },
  { target: 'pipeline-accepted', role: 'recruiter', click: true, holdMs: 2100 },
  { target: 'student-tab', role: 'recruiter', click: true, holdMs: 1700 },
]

export function HeroVisual({ forcedRole = null }: HeroVisualProps) {
  const reduceMotion = useReducedMotion()
  const containerRef = useRef<HTMLDivElement>(null)
  const bookmarkRef = useRef<HTMLDivElement>(null)
  const progressRef = useRef<HTMLDivElement>(null)
  const recruiterTabRef = useRef<HTMLButtonElement>(null)
  const studentTabRef = useRef<HTMLButtonElement>(null)
  const acceptedTabRef = useRef<HTMLDivElement>(null)

  const [stepIndex, setStepIndex] = useState(0)
  const [demoRole, setDemoRole] = useState<HeroPreviewRole>('student')
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number } | null>(null)
  const [isClicking, setIsClicking] = useState(false)
  const [isBookmarked, setIsBookmarked] = useState(false)
  const [activePipelineTab, setActivePipelineTab] = useState<'under_review' | 'accepted'>(
    'accepted',
  )

  const activeRole: HeroPreviewRole = forcedRole ?? demoRole
  const currentStep = DEMO_SEQUENCE[stepIndex] ?? INITIAL_STEP
  const hoveredTarget = reduceMotion || forcedRole ? null : currentStep.target

  const measureTarget = useCallback((target: DemoTarget) => {
    const container = containerRef.current
    if (!container) return

    const refMap: Record<DemoTarget, HTMLElement | null> = {
      bookmark: bookmarkRef.current,
      progress: progressRef.current,
      'recruiter-tab': recruiterTabRef.current,
      'student-tab': studentTabRef.current,
      'pipeline-accepted': acceptedTabRef.current,
    }

    const el = refMap[target]
    if (!el) return

    const cRect = container.getBoundingClientRect()
    const tRect = el.getBoundingClientRect()
    if (cRect.width === 0 || tRect.width === 0) return

    setCursorPos({
      x: tRect.left - cRect.left + tRect.width * 0.5,
      y: tRect.top - cRect.top + tRect.height * 0.55,
    })
  }, [])

  // Pause auto-demo while the user hovers "I'm a Student" or "I'm a Recruiter"
  useEffect(() => {
    if (reduceMotion || forcedRole) return

    const step = DEMO_SEQUENCE[stepIndex] ?? INITIAL_STEP
    measureTarget(step.target)

    let clickStartTimer: ReturnType<typeof setTimeout> | undefined
    let clickEndTimer: ReturnType<typeof setTimeout> | undefined

    if (step.click) {
      clickStartTimer = setTimeout(() => {
        setIsClicking(true)
        if (step.target === 'bookmark') {
          setIsBookmarked(true)
        } else if (step.target === 'recruiter-tab') {
          setDemoRole('recruiter')
          setActivePipelineTab('under_review')
        } else if (step.target === 'pipeline-accepted') {
          setActivePipelineTab('accepted')
        } else if (step.target === 'student-tab') {
          setDemoRole('student')
          setIsBookmarked(false)
        }
        clickEndTimer = setTimeout(() => setIsClicking(false), 260)
      }, 650)
    }

    const nextTimer = setTimeout(() => {
      setStepIndex((prev) => (prev + 1) % DEMO_SEQUENCE.length)
    }, step.holdMs)

    return () => {
      if (clickStartTimer) clearTimeout(clickStartTimer)
      if (clickEndTimer) clearTimeout(clickEndTimer)
      clearTimeout(nextTimer)
    }
  }, [stepIndex, reduceMotion, forcedRole, measureTarget])

  // Move cursor smoothly to the matching top pill when forcedRole changes
  useEffect(() => {
    if (reduceMotion || !forcedRole) return
    measureTarget(forcedRole === 'student' ? 'student-tab' : 'recruiter-tab')
  }, [forcedRole, measureTarget, reduceMotion])

  useEffect(() => {
    if (reduceMotion) return
    const handleResize = () => {
      if (forcedRole) {
        measureTarget(forcedRole === 'student' ? 'student-tab' : 'recruiter-tab')
      } else {
        measureTarget(currentStep.target)
      }
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [currentStep.target, forcedRole, measureTarget, reduceMotion])

  const navItems = activeRole === 'student' ? STUDENT_NAV : RECRUITER_NAV

  return (
    <div ref={containerRef} className="relative mx-auto w-full max-w-[680px] lg:max-w-none">
      <div className="overflow-hidden rounded-2xl border border-border-subtle bg-card shadow-[0_24px_60px_-24px_rgba(15,23,42,0.14)] sm:rounded-3xl">
        <div className="grid grid-cols-1 sm:grid-cols-[156px_1fr]">
          {/* Mini Sidebar */}
          <aside
            aria-label="Preview navigation"
            className="hidden border-r border-border-subtle bg-bg-page/60 p-4 sm:flex sm:flex-col"
          >
            <div className="px-2 py-1 text-sm font-extrabold tracking-tight text-text-main">
              Hire Me<span className="text-brand">.</span>{' '}
              <span className="text-[10px] font-semibold tracking-normal text-text-muted">
                by <span className="font-extrabold text-brand-dark">DK24</span>
              </span>
            </div>

            <nav className="mt-5 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon
                return (
                  <div
                    key={item.label}
                    className={
                      item.active
                        ? 'flex items-center gap-2.5 rounded-xl bg-brand-light px-3 py-2 text-xs font-semibold text-brand-dark'
                        : 'flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-text-muted'
                    }
                  >
                    <Icon className="size-3.5 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </div>
                )
              })}
            </nav>
          </aside>

          {/* Main Dashboard Preview */}
          <div className="min-w-0 bg-card p-4 sm:p-5">
            {/* Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle/70 pb-3">
              <div className="hidden items-center gap-1.5 rounded-xl border border-border-subtle bg-bg-page px-2.5 py-1 text-[11px] text-text-muted md:inline-flex">
                <Search className="size-3" aria-hidden="true" />
                <span>
                  {activeRole === 'recruiter'
                    ? 'Search candidates, jobs...'
                    : 'Search jobs, skills...'}
                </span>
              </div>

              <div className="text-xs font-extrabold tracking-tight text-text-main sm:hidden">
                Hire Me<span className="text-brand">.</span>{' '}
                <span className="text-[10px] font-semibold tracking-normal text-text-muted">
                  by <span className="font-extrabold text-brand-dark">DK24</span>
                </span>
              </div>

              {/* Role Switcher Pill */}
              <div className="inline-flex items-center rounded-full border border-border-subtle bg-bg-page p-0.5 text-[11px] font-semibold">
                <button
                  ref={studentTabRef}
                  type="button"
                  onClick={() => setDemoRole('student')}
                  className={cn(
                    'inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 transition-all duration-300',
                    activeRole === 'student'
                      ? 'bg-brand-light text-brand-dark shadow-2xs'
                      : 'text-text-muted hover:text-text-main',
                  )}
                >
                  <GraduationCap className="size-3.5" aria-hidden="true" />
                  Student
                </button>
                <button
                  ref={recruiterTabRef}
                  type="button"
                  onClick={() => setDemoRole('recruiter')}
                  className={cn(
                    'inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 transition-all duration-300',
                    activeRole === 'recruiter'
                      ? 'bg-recruiter-light text-recruiter-dark shadow-2xs'
                      : 'text-text-muted hover:text-text-main',
                  )}
                >
                  <Building2 className="size-3.5" aria-hidden="true" />
                  Recruiter
                </button>
              </div>

              {/* Right Icons */}
              <div className="flex items-center gap-2">
                <span className="flex size-7 items-center justify-center rounded-full border border-border-subtle bg-card text-text-muted">
                  <Bell className="size-3.5" aria-hidden="true" />
                </span>
                <span
                  className={cn(
                    'flex size-7 items-center justify-center rounded-full text-[10px] font-bold text-white transition-colors',
                    activeRole === 'student' ? 'bg-brand-dark' : 'bg-action-dark',
                  )}
                >
                  {activeRole === 'student' ? 'AR' : 'DK'}
                </span>
              </div>
            </div>

            {/* Locked-Height Crossfade Stack (zero layout shift between Student & Recruiter) */}
            <div className="mt-4 grid">
              {/* Student View */}
              <motion.div
                aria-hidden={activeRole !== 'student'}
                initial={false}
                animate={{
                  opacity: activeRole === 'student' ? 1 : 0,
                  y: activeRole === 'student' ? 0 : 6,
                }}
                transition={{ duration: reduceMotion ? 0 : 0.22, ease: 'easeOut' }}
                className={cn(
                  'col-start-1 row-start-1',
                  activeRole !== 'student' && 'pointer-events-none select-none',
                )}
              >
                <div>
                  <p className="text-base font-bold tracking-tight text-text-main sm:text-lg">
                    Welcome, Ananya <span aria-hidden="true">👋</span>
                  </p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-text-muted">
                    <Dk24VerifiedIcon className="size-3.5 text-brand" />
                    <span className="font-semibold text-text-main">DK24 Verified</span>
                    <span>· B.E. Computer Science · 2026</span>
                  </p>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-[0.95fr_1.15fr]">
                  <div className="space-y-3">
                    <div
                      ref={progressRef}
                      className={cn(
                        'rounded-xl border bg-card p-3.5 transition-all duration-300',
                        hoveredTarget === 'progress'
                          ? '-translate-y-0.5 border-brand/60 shadow-sm'
                          : 'border-border-subtle',
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-text-main">Application Progress</p>
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-dark">
                          View all
                          <ArrowRight className="size-3" aria-hidden="true" />
                        </span>
                      </div>

                      <div className="mt-2.5 space-y-2">
                        {APPLICATION_PROGRESS.map((row) => (
                          <div
                            key={row.label}
                            className="flex items-center justify-between text-[11px]"
                          >
                            <span className="inline-flex items-center gap-2 font-medium text-text-main">
                              <span className="size-1.5 rounded-full bg-brand/70" />
                              {row.label}
                            </span>
                            <span className="font-bold text-text-main">{row.count}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-xl border border-border-subtle bg-card p-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-text-main">Your Profile</p>
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-dark">
                          Edit
                          <ArrowRight className="size-3" aria-hidden="true" />
                        </span>
                      </div>

                      <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div className="h-full w-4/5 rounded-full bg-brand" />
                      </div>
                      <p className="mt-1.5 text-[11px] text-text-muted">80% complete</p>

                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {PROFILE_SKILLS.map((skill) => (
                          <span
                            key={skill}
                            className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-text-main"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl border border-border-subtle bg-card p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-text-main">Recommended Jobs</p>
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-dark">
                        View all
                        <ArrowRight className="size-3" aria-hidden="true" />
                      </span>
                    </div>

                    <div className="mt-3 space-y-3">
                      {RECOMMENDED_JOBS.map((job, idx) => {
                        const isFirst = idx === 0
                        return (
                          <div
                            key={job.title}
                            className={cn(
                              'flex items-start justify-between gap-2 rounded-lg p-1.5 -m-1.5 transition-colors duration-300',
                              isFirst && hoveredTarget === 'bookmark' && 'bg-bg-page',
                            )}
                          >
                            <div className="flex min-w-0 items-start gap-2.5">
                              <span
                                className={`flex size-7 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold ${job.badgeClass}`}
                              >
                                {job.initial}
                              </span>
                              <div className="min-w-0">
                                <p className="truncate text-xs font-semibold text-text-main">
                                  {job.title}
                                </p>
                                <p className="text-[11px] text-text-muted">{job.company}</p>
                                <div className="mt-1 flex flex-wrap items-center gap-1 text-[10px] text-text-muted">
                                  {job.tags.map((tag) => (
                                    <span key={tag} className="rounded bg-slate-100 px-1.5 py-0.5">
                                      {tag}
                                    </span>
                                  ))}
                                  <span>· {job.deadline}</span>
                                </div>
                              </div>
                            </div>

                            <div
                              ref={isFirst ? bookmarkRef : undefined}
                              className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md"
                            >
                              <Bookmark
                                className={cn(
                                  'size-3.5 transition-all duration-300',
                                  isFirst && isBookmarked
                                    ? 'scale-110 fill-brand text-brand-dark'
                                    : 'text-text-muted',
                                )}
                                aria-hidden="true"
                              />
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* Recruiter View */}
              <motion.div
                aria-hidden={activeRole !== 'recruiter'}
                initial={false}
                animate={{
                  opacity: activeRole === 'recruiter' ? 1 : 0,
                  y: activeRole === 'recruiter' ? 0 : 6,
                }}
                transition={{ duration: reduceMotion ? 0 : 0.22, ease: 'easeOut' }}
                className={cn(
                  'col-start-1 row-start-1 space-y-3.5',
                  activeRole !== 'recruiter' && 'pointer-events-none select-none',
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-brand-dark">
                      Recruiter Dashboard
                    </p>
                    <p className="text-base font-bold tracking-tight text-text-main sm:text-lg">
                      Welcome back, DK24!
                    </p>
                    <p className="text-[11px] text-text-muted">
                      Here is an overview of your recruitment activity and hiring pipeline.
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="hidden rounded-lg border border-border-subtle bg-card px-2.5 py-1 text-[10px] font-semibold text-text-main sm:inline-block">
                      Find Candidates
                    </span>
                    <span className="rounded-lg bg-action-dark px-2.5 py-1 text-[10px] font-semibold text-white">
                      Edit Company Profile
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div className="rounded-xl border border-border-subtle bg-card p-2.5 sm:p-3">
                    <div className="flex items-center justify-between text-[11px] text-text-muted">
                      <span>Active Jobs</span>
                      <Briefcase className="size-3.5 shrink-0" aria-hidden="true" />
                    </div>
                    <p className="mt-1 text-base font-extrabold text-text-main sm:text-lg">2</p>
                    <p className="text-[10px] text-text-muted">3 total postings</p>
                  </div>

                  <div className="rounded-xl border border-border-subtle bg-card p-2.5 sm:p-3">
                    <div className="flex items-center justify-between text-[11px] text-text-muted">
                      <span>Applicants</span>
                      <Users className="size-3.5 shrink-0" aria-hidden="true" />
                    </div>
                    <p className="mt-1 text-base font-extrabold text-text-main sm:text-lg">2</p>
                    <p className="text-[10px] text-text-muted">All time</p>
                  </div>

                  <div className="rounded-xl border border-border-subtle bg-card p-2.5 sm:p-3">
                    <div className="flex items-center justify-between text-[11px] text-text-muted">
                      <span>Pending</span>
                      <Clock className="size-3.5 shrink-0" aria-hidden="true" />
                    </div>
                    <p className="mt-1 text-base font-extrabold text-text-main sm:text-lg">1</p>
                    <p className="text-[10px] text-text-muted">Needs action</p>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-text-main">
                        Applicant Pipeline Management
                      </p>
                      <p className="text-[10px] text-text-muted">
                        Review and progress candidates through each stage of your hiring pipeline.
                      </p>
                    </div>

                    <div className="hidden items-center gap-1.5 sm:flex">
                      <span className="rounded-lg border border-border-subtle bg-card px-2 py-1 text-[10px] font-medium text-text-main">
                        All Postings (2)
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1 rounded-xl bg-bg-page p-1">
                    {PIPELINE_TABS.map((tab) => {
                      const isActive = tab.id === activePipelineTab
                      return (
                        <div
                          key={tab.id}
                          ref={tab.id === 'accepted' ? acceptedTabRef : undefined}
                          className={cn(
                            'inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-semibold transition-all',
                            isActive ? 'bg-card text-text-main shadow-2xs' : 'text-text-muted',
                          )}
                        >
                          <span>{tab.label}</span>
                          <span className="rounded bg-slate-100 px-1 py-0.2 text-[9px] font-bold">
                            {tab.count}
                          </span>
                        </div>
                      )
                    })}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-subtle bg-card p-3">
                    <div className="flex items-center gap-2.5">
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-[11px] font-bold text-amber-800">
                        KH
                      </span>
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-bold text-text-main">Kaushik H S</span>
                          <span className="text-[10px] text-text-muted">Class of 2026</span>
                          <span
                            className={cn(
                              'rounded-full px-2 py-0.5 text-[9px] font-bold',
                              activePipelineTab === 'accepted'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-blue-50 text-blue-700',
                            )}
                          >
                            {activePipelineTab === 'accepted' ? '• Accepted' : '• Under Review'}
                          </span>
                        </div>
                        <p className="text-[10px] text-text-muted">
                          Applied for: SDE Intern · Applied Nov 18, 2026
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-semibold text-emerald-700">
                        <CheckCircle2 className="size-3" aria-hidden="true" />
                        {activePipelineTab === 'accepted' ? 'Accepted' : 'Reviewing'}
                      </span>
                      <span className="rounded-lg border border-border-subtle px-2 py-1 text-[10px] font-semibold text-text-main">
                        View Profile
                      </span>
                      <span className="rounded-lg bg-action-dark px-2 py-1 text-[10px] font-semibold text-white">
                        Contact
                      </span>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </div>

      {/* Animated Demo Cursor */}
      {!reduceMotion && cursorPos && (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 z-20"
          initial={{ x: cursorPos.x, y: cursorPos.y, opacity: 0 }}
          animate={{
            x: cursorPos.x,
            y: cursorPos.y,
            opacity: 1,
            scale: isClicking ? 0.85 : 1,
          }}
          transition={{
            x: { type: 'spring', stiffness: 160, damping: 22 },
            y: { type: 'spring', stiffness: 160, damping: 22 },
            scale: { duration: 0.14 },
            opacity: { duration: 0.25 },
          }}
        >
          {isClicking && (
            <motion.span
              initial={{ scale: 0.4, opacity: 0.7 }}
              animate={{ scale: 2.2, opacity: 0 }}
              transition={{ duration: 0.45, ease: 'easeOut' }}
              className="absolute -left-2 -top-2 size-5 rounded-full bg-brand/40"
            />
          )}
          <MousePointer2
            className="size-5 fill-action-dark text-white drop-shadow-[0_3px_6px_rgba(15,23,42,0.35)]"
            strokeWidth={1.75}
          />
        </motion.div>
      )}
    </div>
  )
}

export default HeroVisual
