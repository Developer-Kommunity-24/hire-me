'use client'

import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export interface SetupBoardProps {
  title: string
  children: ReactNode
  className?: string
}

export function SetupBoard({ title, children, className }: SetupBoardProps) {
  return (
    <aside
      aria-label={title}
      className={cn(
        'relative flex h-full w-full flex-col overflow-hidden rounded-2xl border border-border-subtle/80 bg-[#fafafa] p-6 sm:rounded-[22px] sm:p-8',
        className,
      )}
      style={{
        backgroundImage: 'radial-gradient(#e2e8f0 1px, transparent 1px)',
        backgroundSize: '22px 22px',
      }}
    >
      <p className="relative z-10 shrink-0 text-[13px] font-medium text-text-muted">{title}</p>

      <div className="relative z-10 flex flex-1 items-center justify-center py-6">
        <div className="grid w-full max-w-[360px] grid-cols-1 gap-2.5 sm:grid-cols-2">
          {children}
        </div>
      </div>
    </aside>
  )
}

export interface SetupBoardTileProps {
  label: string
  status?: 'empty' | 'active' | 'filled'
  colSpan?: 1 | 2
  children?: ReactNode
  className?: string
}

export function SetupBoardTile({
  label,
  status = 'empty',
  colSpan = 1,
  children,
  className,
}: SetupBoardTileProps) {
  const hasContent = Boolean(children)
  const isActive = status === 'active'
  const isFilled = status === 'filled' || hasContent

  return (
    <div
      className={cn(
        'rounded-xl border px-4 py-3.5 transition-colors duration-200',
        colSpan === 2 && 'sm:col-span-2',
        !isFilled && !isActive && 'border-border-subtle/60 bg-white/45',
        isActive && !hasContent && 'border-border-muted bg-white/80',
        isFilled && 'border-border-subtle bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]',
        isActive && hasContent && 'border-slate-300',
        className,
      )}
    >
      <p
        className={cn(
          'text-[10px] font-medium uppercase tracking-[0.08em]',
          isFilled || isActive ? 'text-text-muted' : 'text-text-muted/55',
        )}
      >
        + {label}
      </p>

      {hasContent ? (
        <div className="mt-2">{children}</div>
      ) : (
        <div className="mt-3">
          <div className="h-px w-16 bg-border-subtle/90" />
        </div>
      )}
    </div>
  )
}
