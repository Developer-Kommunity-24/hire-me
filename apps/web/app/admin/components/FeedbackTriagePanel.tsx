'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  AlertCircle,
  Bug,
  Check,
  CheckCircle2,
  Clock,
  Code2,
  Copy,
  Globe,
  HelpCircle,
  Inbox,
  Lightbulb,
  Monitor,
  RefreshCw,
  Search,
  ShieldAlert,
  Terminal,
  User,
  UserCog,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  fetchAdminFeedback,
  feedbackQueryKeys,
  updateAdminFeedback,
  type FeedbackCategory,
  type FeedbackReportItem,
  type FeedbackSeverity,
  type FeedbackStatus,
  type FeedbackStatusCounts,
} from '@/lib/feedback-api'
import { cn } from '@/lib/utils'

const CATEGORY_META: Record<
  FeedbackCategory,
  { label: string; icon: React.ComponentType<{ className?: string }> }
> = {
  bug: { label: 'Bug / Error', icon: Bug },
  verification_issue: { label: 'DK24 Verification', icon: ShieldAlert },
  account_issue: { label: 'Account / Login', icon: UserCog },
  feature_request: { label: 'Suggestion', icon: Lightbulb },
  other: { label: 'Other', icon: HelpCircle },
}

const SEVERITY_META: Record<FeedbackSeverity, { label: string; badgeClass: string }> = {
  critical: {
    label: 'Blocking',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
  },
  high: {
    label: 'High',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  medium: {
    label: 'Medium',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  low: {
    label: 'Low',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
  },
}

const STATUS_META: Record<FeedbackStatus, { label: string; badgeClass: string }> = {
  open: {
    label: 'Open',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  investigating: {
    label: 'Investigating',
    badgeClass: 'bg-purple-50 text-purple-700 border-purple-200',
  },
  resolved: {
    label: 'Resolved',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  dismissed: {
    label: 'Dismissed',
    badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
  },
}

const STATUS_SUMMARY_CARDS: Array<{
  filterValue: FeedbackStatus | ''
  countKey: keyof FeedbackStatusCounts
  label: string
  activeClass: string
  hoverClass: string
  labelClass: string
  valueClass: string
  colSpanClass?: string
}> = [
  {
    filterValue: '',
    countKey: 'total',
    label: 'All Reports',
    activeClass: 'border-slate-900 bg-white shadow-xs ring-1 ring-slate-900/10',
    hoverClass: 'hover:border-slate-300',
    labelClass: 'text-slate-500',
    valueClass: 'text-slate-900',
  },
  {
    filterValue: 'open',
    countKey: 'open',
    label: 'Open',
    activeClass: 'border-amber-500 bg-amber-50/60 shadow-xs',
    hoverClass: 'hover:border-amber-300',
    labelClass: 'text-amber-700',
    valueClass: 'text-amber-900',
  },
  {
    filterValue: 'investigating',
    countKey: 'investigating',
    label: 'Investigating',
    activeClass: 'border-purple-500 bg-purple-50/60 shadow-xs',
    hoverClass: 'hover:border-purple-300',
    labelClass: 'text-purple-700',
    valueClass: 'text-purple-900',
  },
  {
    filterValue: 'resolved',
    countKey: 'resolved',
    label: 'Resolved',
    activeClass: 'border-emerald-500 bg-emerald-50/60 shadow-xs',
    hoverClass: 'hover:border-emerald-300',
    labelClass: 'text-emerald-700',
    valueClass: 'text-emerald-900',
  },
  {
    filterValue: 'dismissed',
    countKey: 'dismissed',
    label: 'Dismissed',
    activeClass: 'border-slate-500 bg-slate-100 shadow-xs',
    hoverClass: 'hover:border-slate-300',
    labelClass: 'text-slate-600',
    valueClass: 'text-slate-800',
    colSpanClass: 'col-span-2 sm:col-span-1',
  },
]

interface ParsedRecentError {
  source?: string
  message?: string
  detail?: string
  timestamp?: string
}

function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function getShortId(id: string): string {
  return `#${id.slice(0, 8).toUpperCase()}`
}

export function FeedbackTriagePanel() {
  const queryClient = useQueryClient()

  const [statusFilter, setStatusFilter] = useState<FeedbackStatus | ''>('')
  const [categoryFilter, setCategoryFilter] = useState<FeedbackCategory | ''>('')
  const [severityFilter, setSeverityFilter] = useState<FeedbackSeverity | ''>('')
  const [searchText, setSearchText] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [rawJsonReportId, setRawJsonReportId] = useState<string | null>(null)
  const [copiedId, setCopiedId] = useState(false)

  // Editable triage fields for the selected report
  const [editStatus, setEditStatus] = useState<FeedbackStatus>('open')
  const [editSeverity, setEditSeverity] = useState<FeedbackSeverity>('medium')
  const [editNotes, setEditNotes] = useState('')

  const queryParams = {
    ...(statusFilter ? { status: statusFilter } : {}),
    ...(categoryFilter ? { category: categoryFilter } : {}),
    ...(severityFilter ? { severity: severityFilter } : {}),
    ...(searchText.trim() ? { q: searchText.trim() } : {}),
  }

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: feedbackQueryKeys.list(queryParams),
    queryFn: () => fetchAdminFeedback(queryParams),
  })

  const items = useMemo(() => data?.items ?? [], [data?.items])
  const counts = data?.counts ?? {
    total: 0,
    open: 0,
    investigating: 0,
    resolved: 0,
    dismissed: 0,
  }

  // Keep a selected report active whenever items load or filters change
  useEffect(() => {
    if (items.length === 0) {
      setSelectedId(null)
      return
    }
    const stillExists = selectedId && items.some((item) => item.id === selectedId)
    if (!stillExists && items[0]) {
      setSelectedId(items[0].id)
    }
  }, [items, selectedId])

  const selectedReport: FeedbackReportItem | null =
    items.find((item) => item.id === selectedId) ?? null
  const showRawJson = selectedReport !== null && rawJsonReportId === selectedReport.id

  // Sync triage form fields only when switching to a different report
  const prevSelectedIdRef = useRef<string | null>(null)
  useEffect(() => {
    if (selectedReport && prevSelectedIdRef.current !== selectedReport.id) {
      prevSelectedIdRef.current = selectedReport.id
      setEditStatus(selectedReport.status)
      setEditSeverity(selectedReport.severity)
      setEditNotes(selectedReport.adminNotes ?? '')
    } else if (!selectedReport) {
      prevSelectedIdRef.current = null
    }
  }, [selectedReport])

  const updateMutation = useMutation({
    mutationFn: (vars: {
      id: string
      status: FeedbackStatus
      severity: FeedbackSeverity
      adminNotes: string
    }) =>
      updateAdminFeedback(vars.id, {
        status: vars.status,
        severity: vars.severity,
        adminNotes: vars.adminNotes.trim() || null,
      }),
    onSuccess: () => {
      toast.success('Issue triage updated')
      queryClient.invalidateQueries({ queryKey: feedbackQueryKeys.all })
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Failed to update issue triage')
    },
  })

  const handleSaveTriage = (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedReport) return
    updateMutation.mutate({
      id: selectedReport.id,
      status: editStatus,
      severity: editSeverity,
      adminNotes: editNotes,
    })
  }

  const handleCopyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedId(true)
      toast.success(`${label} copied`)
      setTimeout(() => setCopiedId(false), 1600)
    } catch {
      toast.error(`Could not copy ${label.toLowerCase()}`)
    }
  }

  const diagnostics = selectedReport?.diagnostics ?? {}
  const recentErrors: ParsedRecentError[] = Array.isArray(diagnostics.recentErrors)
    ? (diagnostics.recentErrors as ParsedRecentError[])
    : []

  const hasUnsavedChanges =
    selectedReport !== null &&
    (editStatus !== selectedReport.status ||
      editSeverity !== selectedReport.severity ||
      editNotes !== (selectedReport.adminNotes ?? ''))

  return (
    <div className="space-y-4">
      {/* Status Metric Summary Pills */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {STATUS_SUMMARY_CARDS.map((card) => {
          const isActive = statusFilter === card.filterValue
          return (
            <button
              key={card.countKey}
              type="button"
              onClick={() =>
                setStatusFilter(
                  card.filterValue === ''
                    ? ''
                    : statusFilter === card.filterValue
                      ? ''
                      : card.filterValue,
                )
              }
              className={cn(
                'rounded-2xl border p-3.5 text-left transition-all cursor-pointer',
                card.colSpanClass,
                isActive ? card.activeClass : cn('border-slate-200 bg-white', card.hoverClass),
              )}
            >
              <span className={cn('text-xs font-medium block', card.labelClass)}>{card.label}</span>
              <span className={cn('text-xl font-bold mt-1 block', card.valueClass)}>
                {counts[card.countKey]}
              </span>
            </button>
          )
        })}
      </div>

      {/* Filters & Search Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center gap-3 bg-white rounded-2xl border border-slate-200 p-3.5 shadow-2xs">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
          <input
            type="text"
            aria-label="Search feedback reports"
            placeholder="Search by summary, description, email, route, or ticket ID..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as FeedbackCategory | '')}
            className="border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="">All Categories</option>
            <option value="bug">Bug / Error</option>
            <option value="verification_issue">DK24 Verification</option>
            <option value="account_issue">Account / Login</option>
            <option value="feature_request">Suggestion</option>
            <option value="other">Other</option>
          </select>

          <select
            aria-label="Filter by severity"
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value as FeedbackSeverity | '')}
            className="border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="">All Severities</option>
            <option value="critical">Blocking</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void refetch()}
            disabled={isFetching}
          >
            <RefreshCw className={cn('w-3.5 h-3.5', isFetching && 'animate-spin')} />
            <span>Refresh</span>
          </Button>
        </div>
      </div>

      {/* Split Pane: Queue List + Diagnostic Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left Pane: Report Queue */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200/80 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">
              Incoming Queue ({items.length})
            </h2>
            <span className="text-[11px] text-slate-500">Newest first</span>
          </div>

          {isLoading ? (
            <div className="p-8 text-center text-sm text-slate-500">Loading feedback queue…</div>
          ) : items.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <Inbox className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-semibold text-slate-700">No matching reports</p>
              <p className="text-xs text-slate-500">
                User submissions from the Need Help? dialog appear here with full diagnostics.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 max-h-[680px] overflow-y-auto">
              {items.map((item) => {
                const isSelected = item.id === selectedReport?.id
                const cat = CATEGORY_META[item.category]
                const CatIcon = cat.icon
                const sev = SEVERITY_META[item.severity]
                const stat = STATUS_META[item.status]
                const pathname =
                  typeof item.diagnostics?.pathname === 'string' && item.diagnostics.pathname
                    ? item.diagnostics.pathname
                    : null

                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(item.id)}
                      className={cn(
                        'w-full text-left p-4 transition-colors cursor-pointer space-y-2',
                        isSelected
                          ? 'bg-emerald-50/70 border-l-4 border-l-emerald-600'
                          : 'hover:bg-slate-50/80 border-l-4 border-l-transparent',
                      )}
                    >
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-mono text-[11px] font-semibold text-slate-500">
                            {getShortId(item.id)}
                          </span>
                          <span
                            className={cn(
                              'inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border',
                              stat.badgeClass,
                            )}
                          >
                            {stat.label}
                          </span>
                          <span
                            className={cn(
                              'inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border',
                              sev.badgeClass,
                            )}
                          >
                            {sev.label}
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-400">
                          {formatDateTime(item.createdAt)}
                        </span>
                      </div>

                      <div>
                        <p className="text-sm font-semibold text-slate-900 line-clamp-1">
                          {item.subject}
                        </p>
                        <p className="text-xs text-slate-600 line-clamp-2 mt-0.5">
                          {item.description}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 pt-0.5">
                        <span className="inline-flex items-center gap-1 truncate">
                          <CatIcon className="w-3 h-3 shrink-0" />
                          <span>{cat.label}</span>
                          {item.reporterEmail && (
                            <>
                              <span>·</span>
                              <span className="truncate">{item.reporterEmail}</span>
                            </>
                          )}
                        </span>
                        {pathname && (
                          <span className="font-mono text-[10px] bg-slate-100 px-1.5 py-0.5 rounded text-slate-600 shrink-0">
                            {pathname}
                          </span>
                        )}
                      </div>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        {/* Right Pane: Issue Diagnostic Inspector */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-xs p-5">
          {!selectedReport ? (
            <div className="py-16 text-center space-y-2">
              <Terminal className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-semibold text-slate-700">Select a report to diagnose</p>
              <p className="text-xs text-slate-500">
                Inspect user details, route context, captured client errors, and update triage
                status.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Report Header */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-slate-200/80 pb-4">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => void handleCopyText(selectedReport.id, 'Ticket ID')}
                      className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 px-2 py-0.5 rounded-md cursor-pointer"
                      title="Copy full UUID"
                    >
                      <span>{getShortId(selectedReport.id)}</span>
                      {copiedId ? (
                        <Check className="w-3 h-3 text-emerald-600" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                    </button>
                    <span
                      className={cn(
                        'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border',
                        STATUS_META[selectedReport.status].badgeClass,
                      )}
                    >
                      {STATUS_META[selectedReport.status].label}
                    </span>
                    <span
                      className={cn(
                        'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border',
                        SEVERITY_META[selectedReport.severity].badgeClass,
                      )}
                    >
                      {SEVERITY_META[selectedReport.severity].label}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
                      {CATEGORY_META[selectedReport.category].label}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-slate-900 break-words">
                    {selectedReport.subject}
                  </h3>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      Submitted {formatDateTime(selectedReport.createdAt)}
                    </span>
                    {selectedReport.resolvedAt && (
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {selectedReport.status === 'dismissed' ? 'Dismissed' : 'Resolved'}{' '}
                        {formatDateTime(selectedReport.resolvedAt)}
                        {selectedReport.resolvedByUser
                          ? ` by ${selectedReport.resolvedByUser.fullName}`
                          : ''}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Description */}
              <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4 space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  User Description
                </p>
                <p className="text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">
                  {selectedReport.description}
                </p>
              </div>

              {/* Reporter Context + Environment Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="rounded-xl border border-slate-200 p-3.5 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                    <User className="w-3.5 h-3.5 text-slate-500" />
                    <span>Reporter Context</span>
                  </div>
                  <dl className="space-y-1.5 text-xs">
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">Name</dt>
                      <dd className="font-medium text-slate-900 text-right truncate">
                        {selectedReport.reporterName || 'Not provided'}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">Email</dt>
                      <dd className="font-medium text-slate-900 text-right truncate">
                        {selectedReport.reporterEmail || 'Not provided'}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">Account Role</dt>
                      <dd className="font-mono text-[11px] font-semibold text-slate-800">
                        {selectedReport.reporterRole || 'anonymous'}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">User ID</dt>
                      <dd className="font-mono text-[11px] text-slate-600 truncate">
                        {selectedReport.userId || 'Unauthenticated'}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="rounded-xl border border-slate-200 p-3.5 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                    <Monitor className="w-3.5 h-3.5 text-slate-500" />
                    <span>Environment Snapshot</span>
                  </div>
                  <dl className="space-y-1.5 text-xs">
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500 shrink-0">Route</dt>
                      <dd className="font-mono text-[11px] text-slate-900 truncate">
                        {typeof diagnostics.pathname === 'string'
                          ? `${diagnostics.pathname}${typeof diagnostics.search === 'string' ? diagnostics.search : ''}`
                          : selectedReport.pageUrl || '—'}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500 shrink-0">Viewport</dt>
                      <dd className="font-mono text-[11px] text-slate-800">
                        {typeof diagnostics.viewport === 'string' ? diagnostics.viewport : '—'}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500 shrink-0">Timezone</dt>
                      <dd className="text-slate-800 truncate">
                        {typeof diagnostics.timezone === 'string' ? diagnostics.timezone : '—'}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500 shrink-0">Network</dt>
                      <dd className="text-slate-800">
                        {diagnostics.online === false
                          ? 'Offline'
                          : diagnostics.online === true
                            ? 'Online'
                            : '—'}
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>

              {/* Page URL & User Agent + Recent Captured Errors */}
              <div className="rounded-xl border border-slate-200 p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                    <Globe className="w-3.5 h-3.5 text-slate-500" />
                    <span>Diagnostic Telemetry</span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setRawJsonReportId((prev) =>
                        prev === selectedReport.id ? null : selectedReport.id,
                      )
                    }
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                  >
                    <Code2 className="w-3.5 h-3.5" />
                    <span>{showRawJson ? 'Hide Raw JSON' : 'View Raw JSON'}</span>
                  </button>
                </div>

                {selectedReport.pageUrl && (
                  <div className="text-xs">
                    <span className="text-slate-500 font-medium">Page URL: </span>
                    <span className="font-mono text-[11px] text-slate-800 break-all">
                      {selectedReport.pageUrl}
                    </span>
                  </div>
                )}

                {typeof diagnostics.userAgent === 'string' && diagnostics.userAgent && (
                  <div className="text-xs">
                    <span className="text-slate-500 font-medium">User-Agent: </span>
                    <span className="font-mono text-[11px] text-slate-600 break-all">
                      {diagnostics.userAgent}
                    </span>
                  </div>
                )}

                {recentErrors.length > 0 ? (
                  <div className="space-y-1.5 pt-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-700 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5" />
                      Captured Session Errors ({recentErrors.length})
                    </p>
                    <div className="space-y-1.5 max-h-40 overflow-y-auto">
                      {recentErrors.map((err, idx) => (
                        <div
                          key={`${err.timestamp ?? idx}-${idx}`}
                          className="rounded-lg border border-rose-200 bg-rose-50/70 px-3 py-2 text-xs font-mono"
                        >
                          <div className="flex items-center justify-between gap-2 text-[10px] text-rose-700 font-semibold">
                            <span>{(err.source ?? 'error').toUpperCase()}</span>
                            <span>{formatDateTime(err.timestamp)}</span>
                          </div>
                          <p className="text-rose-900 mt-0.5 break-words">
                            {err.message || 'Unknown error'}
                          </p>
                          {err.detail && (
                            <p className="text-[11px] text-rose-700 mt-0.5 break-all">
                              {err.detail}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 italic">
                    No client or API errors were captured in this session prior to submission.
                  </p>
                )}

                {showRawJson && (
                  <pre
                    data-testid="raw-diagnostics-json"
                    className="rounded-lg bg-slate-900 text-slate-100 p-3 text-[11px] overflow-x-auto max-h-56"
                  >
                    {JSON.stringify(diagnostics, null, 2)}
                  </pre>
                )}
              </div>

              {/* Triage & Resolution Form */}
              <form
                onSubmit={handleSaveTriage}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3"
              >
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Issue Triage &amp; Diagnosis Notes
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label htmlFor="triage-status">Status</Label>
                    <select
                      id="triage-status"
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value as FeedbackStatus)}
                      className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    >
                      <option value="open">Open</option>
                      <option value="investigating">Investigating</option>
                      <option value="resolved">Resolved</option>
                      <option value="dismissed">Dismissed</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor="triage-severity">Severity</Label>
                    <select
                      id="triage-severity"
                      value={editSeverity}
                      onChange={(e) => setEditSeverity(e.target.value as FeedbackSeverity)}
                      className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                      <option value="critical">Blocking</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="triage-notes">Internal Diagnostic Notes</Label>
                  <textarea
                    id="triage-notes"
                    rows={3}
                    placeholder="Record root cause, reproduction notes, PR/fix reference, or follow-up details..."
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-y"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-2">
                    {selectedReport.status === 'open' && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={updateMutation.isPending}
                        onClick={() =>
                          updateMutation.mutate({
                            id: selectedReport.id,
                            status: 'investigating',
                            severity: editSeverity,
                            adminNotes: editNotes,
                          })
                        }
                      >
                        Start Investigating
                      </Button>
                    )}
                    {selectedReport.status !== 'resolved' && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={updateMutation.isPending}
                        onClick={() =>
                          updateMutation.mutate({
                            id: selectedReport.id,
                            status: 'resolved',
                            severity: editSeverity,
                            adminNotes: editNotes,
                          })
                        }
                      >
                        Mark Resolved
                      </Button>
                    )}
                  </div>

                  <Button
                    type="submit"
                    size="sm"
                    disabled={updateMutation.isPending || !hasUnsavedChanges}
                  >
                    {updateMutation.isPending ? 'Saving…' : 'Save Triage Update'}
                  </Button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default FeedbackTriagePanel
