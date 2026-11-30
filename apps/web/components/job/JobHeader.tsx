// components/job/JobHeader.tsx

'use client'

import React, { useState, useEffect } from 'react'
import { Job } from '@/app/types/job'
import { Button } from '@/components/ui/button'
import { Bookmark, Share2, MapPin, Building2, Briefcase, Globe, IndianRupee } from 'lucide-react'
import { toast } from 'sonner'
import { ApplyButton } from './ApplyButton'

const SAVED_JOBS_KEY = 'hireme_saved_jobs'

export const JobHeader = ({ job }: { job: Job }) => {
  const [isSaved, setIsSaved] = useState(false)
  const [copied, setCopied] = useState(false)

  // Hydrate saved state from localStorage on mount
  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(SAVED_JOBS_KEY) || '[]') as string[]
      setIsSaved(stored.includes(job.id))
    } catch {
      setIsSaved(false)
    }
  }, [job.id])

  // Toggle Save state in localStorage
  const handleToggleSave = () => {
    try {
      const stored = JSON.parse(localStorage.getItem(SAVED_JOBS_KEY) || '[]') as string[]
      const nextSaved = !isSaved
      const updated = nextSaved
        ? Array.from(new Set([...stored, job.id]))
        : stored.filter((id) => id !== job.id)

      localStorage.setItem(SAVED_JOBS_KEY, JSON.stringify(updated))
      setIsSaved(nextSaved)
      toast.success(nextSaved ? 'Job saved to bookmarks' : 'Removed from saved jobs')
    } catch (err) {
      console.error('Failed to update saved jobs:', err)
      toast.error('Could not update saved state')
    }
  }

  // Safe Share / Copy Link Handler
  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      toast.success('Link copied to clipboard')
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error('Failed to copy URL:', err)
    }
  }

  return (
    <div className="bg-card border rounded-2xl p-4 sm:p-6 space-y-4 shadow-sm">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight">{job.title}</h1>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-2 text-sm text-muted-foreground">
            {job.company && (
              <span className="flex items-center gap-1">
                <Building2 className="w-4 h-4" />
                {job.company}
              </span>
            )}
            {job.location && (
              <span className="flex items-center gap-1">
                <MapPin className="w-4 h-4" />
                {job.location}
              </span>
            )}
            {job.type && (
              <span className="inline-flex items-center gap-1 rounded-md bg-page-subtle px-2.5 py-0.5 text-xs font-medium text-text-main">
                <Briefcase className="w-3.5 h-3.5 text-text-muted" />
                {job.type}
              </span>
            )}
            {job.category && (
              <span className="inline-flex items-center gap-1 rounded-md bg-page-subtle px-2.5 py-0.5 text-xs font-medium text-text-main">
                <Globe className="w-3.5 h-3.5 text-text-muted" />
                {job.category}
              </span>
            )}
            {job.salaryRange && (
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-200/70 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                <IndianRupee className="w-3.5 h-3.5" />
                {job.salaryRange}
              </span>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 w-full sm:w-auto">
          <ApplyButton job={job} />

          <div className="flex-1 sm:flex-initial *:w-full sm:*:w-auto">
            <Button variant={isSaved ? 'default' : 'outline'} onClick={handleToggleSave}>
              <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
              {isSaved ? 'Saved' : 'Save'}
            </Button>
          </div>

          <div className="flex-1 sm:flex-initial *:w-full sm:*:w-auto">
            <Button variant="outline" onClick={handleShare}>
              <Share2 className="w-4 h-4" />
              {copied ? 'Copied!' : 'Share'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
