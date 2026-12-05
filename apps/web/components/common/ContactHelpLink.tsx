'use client'

import React, { useState } from 'react'
import { CircleHelp } from 'lucide-react'
import { cn } from '@/lib/utils'
import { FeedbackDialog } from './FeedbackDialog'

export interface ContactHelpLinkProps {
  label?: string
  placement?: 'top' | 'bottom'
  className?: string
  labelClassName?: string
  userEmail?: string
}

export function ContactHelpLink({
  label = 'Need Help?',
  className,
  labelClassName,
  userEmail,
}: ContactHelpLinkProps) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          'inline-flex items-center gap-1.5 text-xs font-medium text-text-muted hover:text-text-main transition-colors cursor-pointer',
          className,
        )}
        aria-haspopup="dialog"
        aria-expanded={open}
        title="Send feedback or report an issue"
      >
        <CircleHelp className="w-4 h-4 text-text-muted shrink-0" aria-hidden="true" />
        <span className={labelClassName}>{label}</span>
      </button>

      <FeedbackDialog open={open} onOpenChange={setOpen} userEmail={userEmail} />
    </>
  )
}

export default ContactHelpLink
