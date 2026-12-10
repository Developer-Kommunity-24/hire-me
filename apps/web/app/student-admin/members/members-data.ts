import { ApiError, apiFetch, getErrorMessage } from '@/lib/api-client'
import { formatDate } from '@/lib/utils'

// ---- Types ----
export type Member = {
  id: string
  name: string
  usn: string
  email: string
  joinedDate: string | null
  isVerified?: boolean
}

export type NewMember = {
  name: string
  usn: string
  email: string
}

export type ImportResult = {
  total: number
  imported: number
  verified: number
  failures: { index: number; message: string }[]
}

export type MemberRequest = {
  id: string
  studentId: string
  name: string
  email: string
  usn: string
  submittedAt: string | null
  status: 'pending'
}

/** Shape returned by /api/clubs/members (API doc, Domain 10). */
type ApiMember = {
  id: string
  fullName: string
  usn: string
  email: string
  addedAt?: string | null
  createdAt?: string | null
  isVerified?: boolean
}

type ApiMemberRequest = {
  id: string
  studentId: string
  fullName: string
  email: string
  usn: string
  submittedAt?: string | null
  status: 'pending'
}

export const membersQueryKey = ['members'] as const
export const clubRequestsQueryKey = ['club', 'requests'] as const

function toMember(api: ApiMember): Member {
  const dateStr = api.addedAt ?? api.createdAt
  return {
    id: api.id,
    name: api.fullName,
    usn: api.usn,
    email: api.email,
    ...(api.isVerified !== undefined ? { isVerified: api.isVerified } : {}),
    joinedDate: dateStr ? formatDate(dateStr, { month: 'long', year: 'numeric' }, 'en-IN') : null,
  }
}

// ---- API calls (all require the club_admin role) ----
export async function fetchMembers(): Promise<Member[]> {
  const { data } = await apiFetch<{ data: ApiMember[] }>('/api/clubs/members')
  return data.map(toMember)
}

export async function createMember(member: NewMember): Promise<Member> {
  const { data } = await apiFetch<{ data: ApiMember }>('/api/clubs/members', {
    method: 'POST',
    body: { fullName: member.name, usn: member.usn, email: member.email },
  })
  return toMember(data)
}

/**
 * The API has no bulk-delete endpoint, so this fires one DELETE per id.
 * A 404 counts as success (the member is already gone), which keeps retries safe.
 */
export async function deleteMembers(ids: string[]): Promise<void> {
  const results = await Promise.allSettled(
    ids.map((id) =>
      apiFetch<{ data: null }>(`/api/clubs/members/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      }),
    ),
  )

  const failed = results.filter(
    (r) => r.status === 'rejected' && !(r.reason instanceof ApiError && r.reason.status === 404),
  )

  if (failed.length > 0) {
    throw new ApiError(500, `Failed to delete ${failed.length} of ${ids.length} member(s)`)
  }
}

/**
 * The API has no bulk-import endpoint, so rows are POSTed one at a time (in order)
 * and the per-row outcome is reported back instead of failing the whole batch.
 */
export async function importMembers(members: NewMember[]): Promise<ImportResult> {
  const failures: ImportResult['failures'] = []
  let verified = 0

  for (let index = 0; index < members.length; index++) {
    const member = members[index]
    if (!member) continue

    try {
      const created = await createMember(member)
      if (created.isVerified) {
        verified++
      }
    } catch (error) {
      failures.push({
        index,
        message: getErrorMessage(error, 'Failed to import this row'),
      })
    }
  }

  return {
    total: members.length,
    imported: members.length - failures.length,
    verified,
    failures,
  }
}

export async function fetchClubRequests(): Promise<MemberRequest[]> {
  const { data } = await apiFetch<{ data: ApiMemberRequest[] }>('/api/clubs/members/requests')
  return data.map((r) => ({
    id: r.id,
    studentId: r.studentId,
    name: r.fullName,
    email: r.email,
    usn: r.usn,
    submittedAt: r.submittedAt
      ? formatDate(
          r.submittedAt,
          {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          },
          'en-IN',
        )
      : null,
    status: r.status,
  }))
}

export async function acceptMemberRequest(id: string): Promise<void> {
  await apiFetch<{ data: unknown }>(
    `/api/clubs/members/requests/${encodeURIComponent(id)}/accept`,
    {
      method: 'POST',
    },
  )
}

export async function rejectMemberRequest(id: string): Promise<void> {
  await apiFetch<{ data: null }>(`/api/clubs/members/requests/${encodeURIComponent(id)}/reject`, {
    method: 'POST',
  })
}
