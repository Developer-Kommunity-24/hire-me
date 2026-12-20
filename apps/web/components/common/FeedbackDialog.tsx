'use client'

import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { CheckCircle2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { getErrorMessage } from '@/lib/api-client'
import { submitFeedback } from '@/lib/feedback-api'
import { useAuth } from '@/lib/hooks/use-auth'
import {
  FEEDBACK_CATEGORIES,
  FEEDBACK_CATEGORY_LABELS,
  FEEDBACK_MESSAGE_MAX,
  feedbackSchema,
  type FeedbackFormValues,
} from '@/lib/schemas/feedback.schema'

export interface FeedbackDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

const EMPTY_VALUES: FeedbackFormValues = { category: 'bug', message: '', email: '' }

export function FeedbackDialog({ open, onOpenChange }: FeedbackDialogProps) {
  const { user } = useAuth()
  const [submitted, setSubmitted] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const form = useForm<FeedbackFormValues>({
    resolver: zodResolver(feedbackSchema),
    defaultValues: EMPTY_VALUES,
  })

  // Start fresh each time the dialog opens; prefill email for signed-in users.
  useEffect(() => {
    if (open) {
      form.reset({ ...EMPTY_VALUES, email: user?.email ?? '' })
      setSubmitted(false)
      setSubmitError(null)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  // The auth query may resolve after the dialog opens; fill the email only if untouched.
  useEffect(() => {
    if (open && user?.email && !form.getFieldState('email').isDirty && !form.getValues('email')) {
      form.setValue('email', user.email)
    }
  }, [open, user?.email, form])

  const isSubmitting = form.formState.isSubmitting
  const messageLength = form.watch('message').length

  async function onSubmit(values: FeedbackFormValues) {
    setSubmitError(null)
    try {
      await submitFeedback({
        category: values.category,
        message: values.message,
        email: values.email || undefined,
        pagePath: typeof window !== 'undefined' ? window.location.pathname : undefined,
      })
      setSubmitted(true)
    } catch (error) {
      setSubmitError(getErrorMessage(error, 'Could not send your feedback. Please try again.'))
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        {submitted ? (
          <div className="flex flex-col items-center gap-3 py-4 text-center" role="status">
            <CheckCircle2 className="size-10 text-emerald-600" aria-hidden="true" />
            <DialogTitle>Thanks for your feedback!</DialogTitle>
            <DialogDescription>
              We read every message and will use it to improve Hire Me.
            </DialogDescription>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Close
            </Button>
          </div>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Send feedback</DialogTitle>
              <DialogDescription>
                Found a bug or have an idea? Tell us and we&apos;ll take a look.
              </DialogDescription>
            </DialogHeader>

            <Form {...form}>
              <form
                onSubmit={form.handleSubmit(onSubmit)}
                className="flex flex-col gap-3"
                noValidate
              >
                <FormField
                  control={form.control}
                  name="category"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Category</FormLabel>
                      <Select
                        items={FEEDBACK_CATEGORY_LABELS}
                        value={field.value}
                        onValueChange={(value) => field.onChange(value)}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {FEEDBACK_CATEGORIES.map((category) => (
                            <SelectItem key={category} value={category}>
                              {FEEDBACK_CATEGORY_LABELS[category]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="message"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Message</FormLabel>
                      <FormControl>
                        <textarea
                          rows={5}
                          maxLength={FEEDBACK_MESSAGE_MAX + 100}
                          placeholder="What happened, or what would you like to see?"
                          className="flex min-h-[110px] w-full resize-y rounded-xl border border-border-subtle bg-card px-3.5 py-2 text-sm text-text-main shadow-xs placeholder:text-text-muted/60 focus-visible:border-brand focus-visible:ring-1 focus-visible:ring-brand focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid=true]:border-red-500 aria-[invalid=true]:focus-visible:ring-red-500"
                          {...field}
                        />
                      </FormControl>
                      <div className="flex items-start justify-between gap-2">
                        <FormMessage />
                        <span className="ml-auto text-[11px] text-text-muted">
                          {messageLength}/{FEEDBACK_MESSAGE_MAX}
                        </span>
                      </div>
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email (optional)</FormLabel>
                      <FormControl>
                        <Input type="email" placeholder="So we can follow up" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {submitError && (
                  <p role="alert" className="text-sm text-red-500">
                    {submitError}
                  </p>
                )}

                <div className="flex justify-end gap-2 pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => onOpenChange(false)}
                    disabled={isSubmitting}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? 'Sending...' : 'Send feedback'}
                  </Button>
                </div>
              </form>
            </Form>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

export default FeedbackDialog
