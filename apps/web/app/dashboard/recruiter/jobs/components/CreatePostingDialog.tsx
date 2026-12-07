'use client'

import { useState } from 'react'
import { Briefcase, Calendar, Eye, Globe, IndianRupee, MapPin, Pencil, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { FormattedDescription, RichDescriptionEditor } from '@/components/ui/formatted-description'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { SearchableCombobox } from '@/components/ui/searchable-combobox'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { DK_UDUPI_CITY_OPTIONS } from '@/lib/constants/locations'
import { getErrorMessage } from '@/lib/api-client'
import type {
  BackendEmploymentType,
  BackendWorkArrangement,
  CreatePostingInput,
} from '@/lib/postings-api'

interface CreatePostingDialogProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (input: CreatePostingInput) => Promise<void>
  isSubmitting?: boolean
}

const EMPLOYMENT_TYPE_OPTIONS: Record<BackendEmploymentType, string> = {
  full_time: 'Full-time',
  internship: 'Internship',
  part_time: 'Part-time',
  contract: 'Contract',
}

const WORK_ARRANGEMENT_OPTIONS: Record<BackendWorkArrangement, string> = {
  in_person: 'On-site',
  hybrid: 'Hybrid',
  remote: 'Remote',
}

export default function CreatePostingDialog({
  isOpen,
  onClose,
  onSubmit,
  isSubmitting = false,
}: CreatePostingDialogProps) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [stackInput, setStackInput] = useState('')
  const [employmentType, setEmploymentType] = useState<BackendEmploymentType>('full_time')
  const [workArrangement, setWorkArrangement] = useState<BackendWorkArrangement>('hybrid')
  const [location, setLocation] = useState('')
  const [compensation, setCompensation] = useState('')
  const [deadline, setDeadline] = useState('')
  const [isPreviewMode, setIsPreviewMode] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!isOpen) return null

  const stackTags = stackInput
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)

  const handleClose = () => {
    setIsPreviewMode(false)
    onClose()
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (!title.trim()) {
      setError('Job title is required')
      return
    }

    if (!description.trim()) {
      setError('Job description is required')
      return
    }

    const stack = stackInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)

    if (stack.length === 0) {
      setError('Please provide at least one tech stack tag (comma-separated)')
      return
    }

    try {
      await onSubmit({
        title: title.trim(),
        description: description.trim(),
        stack,
        employmentType,
        workArrangement,
        location: location.trim() || undefined,
        compensation: compensation.trim() || undefined,
        deadline: deadline.trim() || undefined,
      })

      setTitle('')
      setDescription('')
      setStackInput('')
      setEmploymentType('full_time')
      setWorkArrangement('hybrid')
      setLocation('')
      setCompensation('')
      setDeadline('')
      setIsPreviewMode(false)
      onClose()
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to create job posting'))
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-posting-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
    >
      <div className="relative w-full max-w-4xl rounded-2xl bg-white p-5 sm:p-6 shadow-2xl">
        <div className="flex items-center justify-between gap-3 border-b border-border-subtle pb-3.5">
          <div>
            <h2 id="create-posting-title" className="text-lg sm:text-xl font-bold text-text-main">
              Create Job Posting
            </h2>
            <p className="mt-0.5 text-sm text-text-muted">
              {isPreviewMode
                ? 'Candidate view preview before publishing.'
                : 'Publish a new career opportunity for DK24 students and candidates.'}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsPreviewMode((prev) => !prev)}
            >
              {isPreviewMode ? (
                <>
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Back to Edit</span>
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Preview</span>
                </>
              )}
            </Button>
            <button
              type="button"
              onClick={handleClose}
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-border-subtle bg-white text-text-muted transition-all hover:bg-slate-50 hover:text-text-main hover:border-slate-300 active:scale-95 shadow-2xs cursor-pointer"
              aria-label="Close dialog"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {error && (
          <div className="mt-3 rounded-lg bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive">
            {error}
          </div>
        )}

        {isPreviewMode ? (
          <div className="mt-4 space-y-4">
            <div className="rounded-xl border border-border-subtle bg-slate-50/70 p-4 space-y-2.5">
              <h3 className="text-lg sm:text-xl font-bold text-text-main">
                {title.trim() || 'Untitled Job Posting'}
              </h3>
              <div className="flex flex-wrap items-center gap-2 text-xs text-text-muted">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="size-3.5" aria-hidden="true" />
                  {location.trim() || 'Location not specified'}
                </span>
                <span className="inline-flex items-center gap-1 rounded-md bg-white border border-border-subtle px-2 py-0.5 font-medium text-text-main">
                  <Briefcase className="size-3" aria-hidden="true" />
                  {EMPLOYMENT_TYPE_OPTIONS[employmentType]}
                </span>
                <span className="inline-flex items-center gap-1 rounded-md bg-white border border-border-subtle px-2 py-0.5 font-medium text-text-main">
                  <Globe className="size-3" aria-hidden="true" />
                  {WORK_ARRANGEMENT_OPTIONS[workArrangement]}
                </span>
                {compensation.trim() && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 font-semibold text-emerald-700">
                    <IndianRupee className="size-3" aria-hidden="true" />
                    {compensation.trim()}
                  </span>
                )}
                {deadline.trim() && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-white border border-border-subtle px-2 py-0.5 font-medium text-text-muted">
                    <Calendar className="size-3" aria-hidden="true" />
                    Deadline: {deadline.trim()}
                  </span>
                )}
              </div>
              {stackTags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {stackTags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-md border border-border-subtle bg-white px-2 py-0.5 text-xs font-medium text-text-muted"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-xl border border-border-subtle bg-white p-4 space-y-2 max-h-[38vh] overflow-y-auto">
              <h4 className="text-sm font-bold text-text-main">About the Role</h4>
              <FormattedDescription content={description} />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border-subtle pt-3.5">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsPreviewMode(false)}
                disabled={isSubmitting}
              >
                Back to Edit
              </Button>
              <Button
                type="button"
                onClick={() => void handleSubmit({ preventDefault: () => {} } as React.FormEvent)}
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Creating...' : 'Publish Posting'}
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4">
            <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
              {/* Left column: Title + Rich Description */}
              <div className="flex flex-col gap-3.5 md:col-span-7">
                <div className="space-y-1.5">
                  <Label htmlFor="posting-title">Job Title *</Label>
                  <Input
                    id="posting-title"
                    placeholder="e.g. Senior Frontend Engineer"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                  />
                </div>

                <div className="flex flex-1 flex-col space-y-1.5">
                  <Label htmlFor="posting-description">Description (About the Role) *</Label>
                  <div className="flex-1">
                    <RichDescriptionEditor
                      id="posting-description"
                      placeholder="Describe the role, responsibilities, and what you're looking for..."
                      value={description}
                      onChange={setDescription}
                      rows={8}
                      required
                      fillHeight
                    />
                  </div>
                </div>
              </div>

              {/* Right column: Tech Stack, Job Details, Location & Timeline */}
              <div className="flex flex-col gap-3.5 md:col-span-5">
                <div className="space-y-1.5">
                  <Label htmlFor="posting-stack">Tech Stack (comma-separated) *</Label>
                  <Input
                    id="posting-stack"
                    placeholder="e.g. React, TypeScript, Next.js, Tailwind CSS"
                    value={stackInput}
                    onChange={(e) => setStackInput(e.target.value)}
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Employment Type *</Label>
                    <div className="w-full">
                      <Select
                        items={EMPLOYMENT_TYPE_OPTIONS}
                        value={employmentType}
                        onValueChange={(val) => setEmploymentType(val as BackendEmploymentType)}
                      >
                        <SelectTrigger aria-label="Select employment type">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="full_time">Full-time</SelectItem>
                          <SelectItem value="internship">Internship</SelectItem>
                          <SelectItem value="part_time">Part-time</SelectItem>
                          <SelectItem value="contract">Contract</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label>Work Arrangement *</Label>
                    <div className="w-full">
                      <Select
                        items={WORK_ARRANGEMENT_OPTIONS}
                        value={workArrangement}
                        onValueChange={(val) => setWorkArrangement(val as BackendWorkArrangement)}
                      >
                        <SelectTrigger aria-label="Select work arrangement">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="in_person">On-site</SelectItem>
                          <SelectItem value="hybrid">Hybrid</SelectItem>
                          <SelectItem value="remote">Remote</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="posting-location">Location (DK–Udupi Cluster)</Label>
                  <SearchableCombobox
                    id="posting-location"
                    value={location}
                    onChange={setLocation}
                    options={DK_UDUPI_CITY_OPTIONS}
                    allowCustom={false}
                    placeholder="Search city (e.g. Mangaluru, Manipal)"
                    emptyMessage="Only DK–Udupi cluster cities are supported"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="posting-compensation">Compensation</Label>
                    <Input
                      id="posting-compensation"
                      placeholder="e.g. ₹12–18 LPA"
                      value={compensation}
                      onChange={(e) => setCompensation(e.target.value)}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="posting-deadline">Application Deadline</Label>
                    <Input
                      id="posting-deadline"
                      type="date"
                      value={deadline}
                      onChange={(e) => setDeadline(e.target.value)}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-end gap-3 border-t border-border-subtle pt-3.5">
              <Button type="button" variant="outline" onClick={handleClose} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Creating...' : 'Publish Posting'}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
