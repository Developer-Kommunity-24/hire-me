import React from 'react'
import { CheckCircle2, Clock, Video, XCircle, FileText, Sparkles } from 'lucide-react'
import { cn } from '@/lib/utils'

export type UnifiedStatus =
  | 'applied'
  | 'under_review'
  | 'interviewing'
  | 'shortlisted'
  | 'offered'
  | 'accepted'
  | 'rejected'
  | 'withdrawn'
  | string

export interface StatusBadgeProps {
  status: UnifiedStatus
  className?: string
  showIcon?: boolean
  showDot?: boolean
}

interface BadgeConfig {
  label: string
  className: string
  dotClass: string
  icon: React.ComponentType<{ className?: string }>
}

const STATUS_MAP: Record<string, BadgeConfig> = {
  applied: {
    label: 'Applied',
    className: 'bg-slate-50 text-slate-700 border-slate-200',
    dotClass: 'bg-slate-400',
    icon: FileText,
  },
  under_review: {
    label: 'Under Review',
    className: 'bg-amber-50/80 text-amber-800 border-amber-200',
    dotClass: 'bg-amber-500',
    icon: Clock,
  },
  interviewing: {
    label: 'Interviewing',
    className: 'bg-emerald-50/80 text-emerald-700 border-emerald-200',
    dotClass: 'bg-emerald-500',
    icon: Video,
  },
  shortlisted: {
    label: 'Shortlisted',
    className: 'bg-recruiter-light text-recruiter-dark border-recruiter/20',
    dotClass: 'bg-recruiter',
    icon: Sparkles,
  },
  accepted: {
    label: 'Accepted',
    className: 'bg-brand-light text-brand-dark border-brand/20',
    dotClass: 'bg-brand',
    icon: CheckCircle2,
  },
  offered: {
    label: 'Offered',
    className: 'bg-brand-light text-brand-dark border-brand/20',
    dotClass: 'bg-brand',
    icon: CheckCircle2,
  },
  rejected: {
    label: 'Rejected',
    className: 'bg-rose-50/80 text-rose-700 border-rose-200',
    dotClass: 'bg-rose-500',
    icon: XCircle,
  },
  withdrawn: {
    label: 'Withdrawn',
    className: 'bg-slate-100 text-slate-600 border-slate-200',
    dotClass: 'bg-slate-400',
    icon: XCircle,
  },
}

export function StatusBadge({
  status,
  className,
  showIcon = false,
  showDot = true,
}: StatusBadgeProps) {
  const normalizedKey = status.toLowerCase()
  const config = STATUS_MAP[normalizedKey] || {
    label: status.replace(/_/g, ' '),
    className: 'bg-slate-50 text-slate-700 border-slate-200',
    dotClass: 'bg-slate-400',
    icon: FileText,
  }

  const IconComponent = config.icon

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border transition-colors shadow-2xs',
        config.className,
        className,
      )}
    >
      {showDot && (
        <span
          className={cn('size-1.5 rounded-full shrink-0', config.dotClass)}
          aria-hidden="true"
        />
      )}
      {showIcon && <IconComponent className="size-3 shrink-0" />}
      <span className="capitalize">{config.label}</span>
    </span>
  )
}

export default StatusBadge
