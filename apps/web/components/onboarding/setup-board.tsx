'use client'

import { LayoutGroup, motion, useReducedMotion } from 'motion/react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

const EASE_OUT = [0.22, 1, 0.36, 1] as const

export interface SetupBoardProps {
  title: string
  children: ReactNode
  className?: string
}

export function SetupBoard({ title, children, className }: SetupBoardProps) {
  const reduceMotion = useReducedMotion()

  return (
    <motion.aside
      aria-label={title}
      initial={reduceMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.25, ease: EASE_OUT }}
      className={cn(
        'relative flex h-full w-full flex-col overflow-hidden rounded-2xl border border-border-subtle/80 bg-[#fafafa] p-5 sm:rounded-[22px] sm:p-6',
        className,
      )}
      style={{
        backgroundImage: 'radial-gradient(#e2e8f0 1px, transparent 1px)',
        backgroundSize: '22px 22px',
      }}
    >
      <p className="relative z-10 shrink-0 text-[13px] font-medium text-text-muted">{title}</p>

      <div className="relative z-10 flex flex-1 items-start justify-center pt-8 sm:pt-12 lg:pt-16">
        <LayoutGroup>
          <div className="grid w-full max-w-[360px] grid-cols-1 gap-2.5 sm:grid-cols-2">
            {children}
          </div>
        </LayoutGroup>
      </div>
    </motion.aside>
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
  const reduceMotion = useReducedMotion()
  const hasContent = Boolean(children)
  const isActive = status === 'active'
  const isFilled = status === 'filled' || hasContent

  return (
    <motion.div
      layout={reduceMotion ? false : 'position'}
      transition={{
        layout: { duration: 0.22, ease: EASE_OUT },
      }}
      className={cn(
        'min-w-0 overflow-hidden rounded-xl border px-4 py-3.5 transition-colors duration-200',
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
          'text-[10px] font-medium uppercase tracking-[0.08em] transition-colors duration-200',
          isFilled || isActive ? 'text-text-muted' : 'text-text-muted/55',
        )}
      >
        + {label}
      </p>

      {hasContent ? (
        <motion.div
          key="filled"
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.18, ease: EASE_OUT }}
          className="mt-2"
        >
          {children}
        </motion.div>
      ) : (
        <motion.div
          key="empty"
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.16, ease: EASE_OUT }}
          className="mt-3"
        >
          <div className="h-px w-16 bg-border-subtle/90" />
        </motion.div>
      )}
    </motion.div>
  )
}
