'use client'

import React, { useState } from 'react'
import { Check, CircleHelp, Copy, MessageSquare } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { FeedbackDialog } from './FeedbackDialog'

const SUPPORT_EMAIL = 'dk24consortium@gmail.com'

export interface ContactHelpLinkProps {
  label?: string
  placement?: 'top' | 'bottom'
  className?: string
  labelClassName?: string
}

export function ContactHelpLink({
  label = 'Need Help?',
  placement = 'bottom',
  className,
  labelClassName,
}: ContactHelpLinkProps) {
  const [copied, setCopied] = useState(false)
  const [feedbackOpen, setFeedbackOpen] = useState(false)

  const handleCopy = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault()
    e.stopPropagation()
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL)
      setCopied(true)
      toast.success('Support email copied')
      setTimeout(() => setCopied(false), 1800)
    } catch {
      toast.error(`Please email ${SUPPORT_EMAIL}`)
    }
  }

  return (
    <div className="relative inline-flex group">
      <a
        href={`mailto:${SUPPORT_EMAIL}`}
        className={cn(
          'inline-flex items-center gap-1.5 text-xs font-medium text-text-muted hover:text-text-main transition-colors',
          className,
        )}
        title={`Contact us: ${SUPPORT_EMAIL}`}
      >
        <CircleHelp className="w-4 h-4 text-text-muted shrink-0" />
        <span className={labelClassName}>{label}</span>
      </a>

      {/* Hover / Focus Popover */}
      <div
        className={cn(
          'invisible opacity-0 pointer-events-none group-hover:visible group-hover:opacity-100 group-hover:pointer-events-auto group-focus-within:visible group-focus-within:opacity-100 group-focus-within:pointer-events-auto transition-all duration-150 absolute z-50',
          placement === 'top' ? 'bottom-full left-0 pb-1.5' : 'top-full right-0 pt-1.5',
        )}
      >
        <div className="rounded-xl border border-border-subtle bg-white px-3 py-2 shadow-lg whitespace-nowrap">
          <div className="flex items-center gap-2">
            <div className="text-left">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-text-muted">
                Contact us
              </p>
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="text-xs font-semibold text-text-main hover:text-brand hover:underline"
              >
                {SUPPORT_EMAIL}
              </a>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              aria-label={`Copy ${SUPPORT_EMAIL}`}
              className="inline-flex items-center gap-1 rounded-lg border border-border-subtle bg-slate-50 px-2 py-1 text-[11px] font-medium text-text-muted hover:bg-slate-100 hover:text-text-main transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3 h-3 text-emerald-600" />
                  <span className="text-emerald-600">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
          <button
            type="button"
            onClick={() => setFeedbackOpen(true)}
            className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border-t border-border-subtle pt-2 text-[11px] font-semibold text-text-main hover:text-brand transition-colors cursor-pointer"
          >
            <MessageSquare className="w-3 h-3" />
            <span>Send feedback</span>
          </button>
        </div>
      </div>

      <FeedbackDialog open={feedbackOpen} onOpenChange={setFeedbackOpen} />
    </div>
  )
}

export default ContactHelpLink
