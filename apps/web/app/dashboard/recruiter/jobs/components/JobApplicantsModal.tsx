'use client'

import { useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ExternalLink, Loader2, Users, X } from 'lucide-react'
import { toast } from 'sonner'
import { getErrorMessage } from '@/lib/api-client'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { recruiterPostingsQueryKey, type JobPostingItem } from '@/lib/postings-api'
import {
  fetchPostingApplicants,
  recruiterQueryKeys,
  updateApplicationStatus,
} from '@/lib/recruiter-api'
import ApplicantProfileModal from '../../components/ApplicantProfileModal'
import CandidateRow from '../../components/CandidateRow'
import { mapPostingApplicantToCandidate, type Candidate, type CandidateStatus } from '../../data'

type StageFilter = 'all' | Exclude<CandidateStatus, 'under_review'>

const STAGE_FILTERS: Array<{ value: StageFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'applied', label: 'Applied' },
  { value: 'shortlisted', label: 'Shortlisted' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'rejected', label: 'Rejected' },
]

interface JobApplicantsModalProps {
  job: JobPostingItem | null
  onClose: () => void
}

export default function JobApplicantsModal({ job, onClose }: JobApplicantsModalProps) {
  const queryClient = useQueryClient()
  const [stageFilter, setStageFilter] = useState<StageFilter>('all')
  const [selectedCandidate, setSelectedCandidate] = useState<Candidate | null>(null)
  const [contactCandidate, setContactCandidate] = useState<Candidate | null>(null)

  useEffect(() => {
    setStageFilter('all')
    setSelectedCandidate(null)
    setContactCandidate(null)
  }, [job?.id])

  useEffect(() => {
    if (!job || selectedCandidate || contactCandidate) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [job, selectedCandidate, contactCandidate, onClose])

  const {
    data: applicants = [],
    isLoading,
    isError,
    refetch,
  } = useQuery<Candidate[]>({
    queryKey: recruiterQueryKeys.postingApplications(job?.id ?? ''),
    queryFn: async () => {
      if (!job) return []
      const rows = await fetchPostingApplicants(job.id)
      return rows.map((row) => mapPostingApplicantToCandidate(row, job.title, job.id))
    },
    enabled: Boolean(job),
    refetchOnMount: 'always',
  })

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: CandidateStatus }) =>
      updateApplicationStatus(id, status),
    onSuccess: () => {
      if (job) {
        queryClient.invalidateQueries({
          queryKey: recruiterQueryKeys.postingApplications(job.id),
        })
      }
      queryClient.invalidateQueries({ queryKey: recruiterQueryKeys.allApplications })
      queryClient.invalidateQueries({ queryKey: recruiterPostingsQueryKey })
      toast.success('Candidate status updated successfully')
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, 'Failed to update candidate status'))
    },
  })

  const stageCounts = useMemo(() => {
    const counts: Record<StageFilter, number> = {
      all: applicants.length,
      applied: 0,
      shortlisted: 0,
      accepted: 0,
      rejected: 0,
    }

    for (const candidate of applicants) {
      const normalizedStatus = candidate.status === 'under_review' ? 'applied' : candidate.status
      counts[normalizedStatus] = (counts[normalizedStatus] ?? 0) + 1
    }
    return counts
  }, [applicants])

  const filteredApplicants = useMemo(() => {
    if (stageFilter === 'all') return applicants
    if (stageFilter === 'applied') {
      return applicants.filter(
        (candidate) => candidate.status === 'applied' || candidate.status === 'under_review',
      )
    }
    return applicants.filter((candidate) => candidate.status === stageFilter)
  }, [applicants, stageFilter])

  if (!job) {
    return null
  }

  return (
    <>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Applicants for ${job.title}`}
        className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4"
        onClick={onClose}
      >
        <div
          className="w-full max-w-4xl rounded-2xl bg-white p-4 sm:p-6 shadow-2xl flex flex-col max-h-[90vh]"
          onClick={(event) => event.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4 shrink-0">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg sm:text-xl font-bold text-text-main truncate">
                  Applicants for {job.title}
                </h2>
                <Badge variant="secondary">
                  {applicants.length} {applicants.length === 1 ? 'applicant' : 'applicants'}
                </Badge>
              </div>
              <p className="mt-1 text-xs text-text-muted">
                Click any applicant to view their full profile.
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-border-subtle bg-white text-text-muted transition-all hover:bg-slate-50 hover:text-text-main hover:border-slate-300 active:scale-95 shadow-2xs cursor-pointer"
              aria-label="Close job applicants"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Stage Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5 py-3 border-b border-slate-100 shrink-0">
            {STAGE_FILTERS.map((stage) => {
              const isActive = stageFilter === stage.value
              return (
                <button
                  key={stage.value}
                  type="button"
                  onClick={() => setStageFilter(stage.value)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-brand text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                  }`}
                >
                  <span>{stage.label}</span>
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] ${
                      isActive ? 'bg-white/20 text-white' : 'bg-white text-slate-700'
                    }`}
                  >
                    {stageCounts[stage.value]}
                  </span>
                </button>
              )
            })}
          </div>

          {/* Applicants List */}
          <div className="flex-1 overflow-y-auto py-4 space-y-3 min-h-[200px]">
            {isLoading ? (
              <div className="flex flex-col items-center justify-center py-14 text-center">
                <Loader2 className="w-6 h-6 animate-spin text-brand mb-2" />
                <p className="text-sm font-medium text-text-muted">Loading applicants...</p>
              </div>
            ) : isError ? (
              <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-8 text-center">
                <p className="text-sm font-semibold text-rose-800">
                  Failed to load applicants for this role.
                </p>
                <div className="mt-3">
                  <Button type="button" variant="outline" size="sm" onClick={() => void refetch()}>
                    Try Again
                  </Button>
                </div>
              </div>
            ) : filteredApplicants.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-10 text-center">
                <Users className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                <p className="text-sm font-semibold text-text-main">
                  {applicants.length === 0 ? 'No applicants yet' : 'No applicants in this stage'}
                </p>
                <p className="mt-1 text-xs text-text-muted">
                  {applicants.length === 0
                    ? `Students who apply for ${job.title} will appear here.`
                    : 'Try switching the stage filter above.'}
                </p>
              </div>
            ) : (
              filteredApplicants.map((candidate) => (
                <CandidateRow
                  key={candidate.id}
                  candidate={candidate}
                  onViewProfile={setSelectedCandidate}
                  onContact={setContactCandidate}
                  onStatusChange={(id, nextStatus) =>
                    statusMutation.mutate({ id, status: nextStatus })
                  }
                  isUpdating={statusMutation.isPending}
                />
              ))
            )}
          </div>
        </div>
      </div>

      {/* Full Applicant Profile Modal */}
      <ApplicantProfileModal
        candidate={selectedCandidate}
        onClose={() => setSelectedCandidate(null)}
      />

      {/* Contact Candidate Dialog */}
      {contactCandidate && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => setContactCandidate(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 className="text-xl font-bold text-text-main">Contact {contactCandidate.name}</h2>
            <p className="mt-2 text-sm text-text-muted">{contactCandidate.email}</p>

            <div className="mt-6 flex flex-wrap gap-3 *:flex-1">
              <Button type="button" variant="outline" onClick={() => setContactCandidate(null)}>
                Cancel
              </Button>

              <Button asChild>
                <a href={`mailto:${contactCandidate.email}`}>
                  <ExternalLink className="w-3.5 h-3.5 mr-1.5" />
                  Send Email
                </a>
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
