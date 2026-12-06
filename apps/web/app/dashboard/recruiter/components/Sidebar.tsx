'use client'

import React from 'react'
import { BriefcaseBusiness, LayoutDashboard, Users } from 'lucide-react'
import CommonSidebar, { type NavItem } from '@/components/common/Sidebar'

const RECRUITER_NAV: NavItem[] = [
  { label: 'Dashboard', href: '/dashboard/recruiter', icon: LayoutDashboard },
  { label: 'Job Postings', href: '/dashboard/recruiter/jobs', icon: BriefcaseBusiness },
  { label: 'Candidates', href: '/dashboard/recruiter/candidates', icon: Users },
]

export default function Sidebar({ className }: { className?: string }) {
  return (
    <CommonSidebar
      items={RECRUITER_NAV}
      brandTitle="Hire Me"
      homeHref="/dashboard/recruiter"
      className={className}
    />
  )
}
