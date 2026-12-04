'use client'

import type { ReactNode } from 'react'
import { BrandLogo } from '@/components/common/BrandLogo'
import { cn } from '@/lib/utils'

export interface SetupShellProps {
  topActions?: ReactNode
  children: ReactNode
  board: ReactNode
  rootId?: string
  contentClassName?: string
}

export function SetupShell({
  topActions,
  children,
  board,
  rootId,
  contentClassName,
}: SetupShellProps) {
  return (
    <div
      id={rootId}
      className="flex min-h-screen w-full flex-col bg-white font-sans text-text-main lg:h-screen lg:flex-row lg:overflow-hidden"
    >
      {/* Left Pane */}
      <div className="flex min-w-0 flex-1 flex-col px-6 py-5 sm:px-10 sm:py-7 lg:w-[56%] lg:flex-none lg:px-14 lg:py-8">
        <header className="flex shrink-0 items-center justify-between gap-4">
          <BrandLogo size="default" />
          {topActions && <div className="flex items-center gap-2">{topActions}</div>}
        </header>

        <main className="flex flex-1 items-center justify-center py-8 lg:min-h-0 lg:overflow-y-auto lg:py-6">
          <div className={cn('w-full max-w-[440px]', contentClassName)}>{children}</div>
        </main>
      </div>

      {/* Right Pane: Full-height dotted board */}
      <div className="shrink-0 p-3 pt-0 sm:p-5 sm:pt-0 lg:h-full lg:w-[44%] lg:p-4 lg:pl-0">
        {board}
      </div>
    </div>
  )
}
