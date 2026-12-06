'use client'

import type { Candidate, CandidateStatus } from '../data'
import UserAvatar from '@/components/student-profile/UserAvatar'
import Dk24VerifiedBadge from '@/components/common/Dk24VerifiedBadge'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Check, CheckCircle2, UserCheck, X, XCircle } from 'lucide-react'

type CandidateRowProps = {
  candidate: Candidate
  onViewProfile: (candidate: Candidate) => void
  onContact: (candidate: Candidate) => void
  onStatusChange?: (candidateId: string, nextStatus: CandidateStatus) => void
  isUpdating?: boolean
}

export default function CandidateRow({
  candidate,
  onViewProfile,
  onContact,
  onStatusChange,
  isUpdating = false,
}: CandidateRowProps) {
  return (
    <div
      onClick={() => onViewProfile(candidate)}
      className="flex flex-col gap-5 rounded-xl border bg-card p-4 sm:p-5 transition-all hover:shadow-sm hover:border-brand/40 cursor-pointer md:flex-row md:items-center md:justify-between"
    >
      <div className="flex min-w-0 items-center gap-4">
        <div className="shrink-0">
          <UserAvatar
            name={candidate.name}
            userId={candidate.studentId || candidate.id}
            email={candidate.email}
            size="40"
            round={false}
            className="rounded-xl shadow-xs"
          />
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation()
                onViewProfile(candidate)
              }}
              className="text-left font-semibold text-foreground hover:text-brand hover:underline cursor-pointer"
            >
              {candidate.name}
            </button>
            {candidate.dk24Status === 'verified' && (
              <Dk24VerifiedBadge iconOnly size="sm" label="DK24 Verified" />
            )}
            {candidate.openToWork && <Badge variant="outline">Available</Badge>}
            {candidate.gradYear && (
              <span className="text-xs text-muted-foreground font-medium">
                Class of {candidate.gradYear}
              </span>
            )}
            <StatusBadge
              status={candidate.status === 'under_review' ? 'applied' : candidate.status}
            />
          </div>

          {candidate.headline && (
            <p className="text-xs text-muted-foreground truncate mt-0.5">{candidate.headline}</p>
          )}
          <p className="text-sm text-muted-foreground">Applied for: {candidate.position}</p>
          <p className="mt-1 text-xs text-muted-foreground">Applied {candidate.appliedAt}</p>

          {candidate.skills && candidate.skills.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {candidate.skills.slice(0, 5).map((skill) => (
                <Badge key={skill} variant="secondary">
                  {skill}
                </Badge>
              ))}
              {candidate.skills.length > 5 && (
                <span className="text-xs text-muted-foreground font-medium self-center">
                  +{candidate.skills.length - 5} more
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      <div
        onClick={(event) => event.stopPropagation()}
        className="flex flex-wrap items-center shrink-0 gap-2"
      >
        {/* State Machine Transition Actions */}
        {onStatusChange &&
          (candidate.status === 'applied' || candidate.status === 'under_review') && (
            <>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={isUpdating}
                onClick={() => onStatusChange(candidate.id, 'shortlisted')}
              >
                <UserCheck className="w-3.5 h-3.5 mr-1 text-purple-600" />
                Shortlist
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={isUpdating}
                onClick={() => onStatusChange(candidate.id, 'rejected')}
              >
                <X className="w-3.5 h-3.5 mr-1 text-rose-600" />
                Reject
              </Button>
            </>
          )}

        {onStatusChange && candidate.status === 'shortlisted' && (
          <>
            <Button
              type="button"
              size="sm"
              disabled={isUpdating}
              onClick={() => onStatusChange(candidate.id, 'accepted')}
            >
              <Check className="w-3.5 h-3.5 mr-1" />
              Accept
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isUpdating}
              onClick={() => onStatusChange(candidate.id, 'rejected')}
            >
              <X className="w-3.5 h-3.5 mr-1 text-rose-600" />
              Reject
            </Button>
          </>
        )}

        {candidate.status === 'accepted' && (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Accepted
          </span>
        )}

        {candidate.status === 'rejected' && (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
            <XCircle className="w-3.5 h-3.5" />
            Rejected
          </span>
        )}

        <Button type="button" size="sm" variant="outline" onClick={() => onViewProfile(candidate)}>
          View Profile
        </Button>

        <Button type="button" size="sm" onClick={() => onContact(candidate)}>
          Contact
        </Button>
      </div>
    </div>
  )
}
