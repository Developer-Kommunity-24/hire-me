'use client'

import React, { useEffect, useState } from 'react'
import {
  AlertTriangle,
  Bug,
  CheckCircle2,
  Lightbulb,
  Loader2,
  Send,
  ShieldAlert,
  UserCog,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  submitFeedback,
  type FeedbackCategory,
  type SubmitFeedbackResult,
} from '@/lib/feedback-api'
import { collectClientDiagnostics, type ClientDiagnostics } from '@/lib/feedback-diagnostics'
import { cn } from '@/lib/utils'

export interface FeedbackDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  userEmail?: string
}

const DK24_SUPPORT_EMAIL = 'dk24consortium@gmail.com'

const TOPIC_OPTIONS: Array<{
  value: FeedbackCategory
  label: string
  icon: React.ComponentType<{ className?: string }>
}> = [
  { value: 'bug', label: 'Bug', icon: Bug },
  { value: 'verification_issue', label: 'Verification', icon: ShieldAlert },
  { value: 'account_issue', label: 'Account', icon: UserCog },
  { value: 'feature_request', label: 'Idea', icon: Lightbulb },
]

export function FeedbackDialog({ open, onOpenChange, userEmail }: FeedbackDialogProps) {
  const [category, setCategory] = useState<FeedbackCategory>('bug')
  const [message, setMessage] = useState('')
  const [contactEmail, setContactEmail] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [submittedResult, setSubmittedResult] = useState<SubmitFeedbackResult | null>(null)
  const [diagnosticsSnapshot, setDiagnosticsSnapshot] = useState<ClientDiagnostics | null>(null)

  useEffect(() => {
    if (open) {
      setDiagnosticsSnapshot(collectClientDiagnostics())
      setErrorMsg(null)
    }
  }, [open])

  const resetForm = () => {
    setCategory('bug')
    setMessage('')
    setContactEmail('')
    setErrorMsg(null)
    setSubmittedResult(null)
  }

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && !isSubmitting) {
      resetForm()
    }
    onOpenChange(nextOpen)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)

    const trimmedMessage = message.trim()
    const trimmedEmail = userEmail ? undefined : contactEmail.trim() || undefined

    if (trimmedMessage.length < 10) {
      setErrorMsg('Please enter at least 10 characters so we can understand the issue.')
      return
    }

    const firstLine = trimmedMessage.split(/\r?\n/)[0]?.trim() ?? trimmedMessage
    const derivedSubject =
      firstLine.length > 90 ? `${firstLine.slice(0, 87).trimEnd()}...` : firstLine

    setIsSubmitting(true)
    try {
      const result = await submitFeedback({
        category,
        severity: 'medium',
        subject: derivedSubject,
        description: trimmedMessage,
        reporterEmail: trimmedEmail,
        pageUrl: diagnosticsSnapshot?.pageUrl || undefined,
        diagnostics: diagnosticsSnapshot ?? collectClientDiagnostics(),
      })

      setSubmittedResult(result)
      toast.success('Feedback sent to the team')
    } catch (err) {
      const errMessage =
        err instanceof Error ? err.message : 'Unable to send feedback right now. Please try again.'
      setErrorMsg(errMessage)
      toast.error(errMessage)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        {submittedResult ? (
          <div className="py-2 text-center space-y-4">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-200">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            </div>

            <div className="space-y-1 text-center [&_[data-slot=dialog-title]]:text-center [&_[data-slot=dialog-description]]:text-center">
              <DialogTitle>Thanks — we got it</DialogTitle>
              <DialogDescription>
                Your report is in our internal portal (
                <span className="font-mono font-semibold text-text-main">
                  #{submittedResult.id.slice(0, 8).toUpperCase()}
                </span>
                ).
              </DialogDescription>
            </div>

            <div className="pt-1 [&_[data-slot=dialog-footer]]:sm:justify-center">
              <DialogFooter>
                <Button type="button" variant="outline" onClick={resetForm}>
                  Send Another
                </Button>
                <Button type="button" onClick={() => handleOpenChange(false)}>
                  Done
                </Button>
              </DialogFooter>
            </div>
          </div>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Send Feedback</DialogTitle>
              <DialogDescription>
                Share a bug, question, or idea with the DK24 team.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              {errorMsg && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700"
                >
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Topic */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {TOPIC_OPTIONS.map((opt) => {
                  const Icon = opt.icon
                  const isSelected = category === opt.value
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setCategory(opt.value)}
                      aria-pressed={isSelected}
                      className={cn(
                        'flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-medium transition-all cursor-pointer',
                        isSelected
                          ? 'border-brand bg-brand-light text-brand-dark font-semibold shadow-2xs'
                          : 'border-border-subtle bg-white text-text-muted hover:border-slate-300 hover:text-text-main',
                      )}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{opt.label}</span>
                    </button>
                  )
                })}
              </div>

              {/* Message */}
              <div className="space-y-1.5">
                <Label htmlFor="feedback-message">What happened?</Label>
                <textarea
                  id="feedback-message"
                  rows={4}
                  placeholder="Describe the issue or share your feedback..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  maxLength={5000}
                  disabled={isSubmitting}
                  required
                  className="w-full rounded-xl border border-input bg-transparent px-3 py-2 text-sm shadow-xs transition-[color,box-shadow] outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 resize-none"
                />
              </div>

              {/* Email only when unauthenticated */}
              {!userEmail && (
                <div className="space-y-1.5">
                  <Label htmlFor="feedback-contact-email">Email (optional)</Label>
                  <Input
                    id="feedback-contact-email"
                    type="email"
                    placeholder="you@college.edu"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    disabled={isSubmitting}
                  />
                </div>
              )}

              {/* DK24 support email */}
              <p className="text-xs text-text-muted">
                Or email{' '}
                <a
                  href={`mailto:${DK24_SUPPORT_EMAIL}`}
                  className="font-medium text-text-main hover:underline"
                >
                  {DK24_SUPPORT_EMAIL}
                </a>
              </p>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleOpenChange(false)}
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>Sending…</span>
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" aria-hidden="true" />
                      <span>Send</span>
                    </>
                  )}
                </Button>
              </DialogFooter>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

export default FeedbackDialog
