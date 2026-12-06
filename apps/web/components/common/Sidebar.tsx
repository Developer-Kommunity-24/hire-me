'use client'

import { useContext, useMemo, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { QueryClientContext } from '@tanstack/react-query'
import {
  Briefcase,
  FileText,
  User,
  Menu,
  X,
  LogOut,
  ShieldCheck,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { BrandLogo } from '@/components/common/BrandLogo'
import { ContactHelpLink } from '@/components/common/ContactHelpLink'
import { cn } from '@/lib/utils'
import { authClient } from '@/lib/auth/client'
import { useAuth } from '@/lib/hooks/use-auth'

export interface NavItem {
  label: string
  href: string
  icon: LucideIcon
}

export const DEFAULT_STUDENT_NAV: NavItem[] = [
  { label: 'Job Feed', href: '/student/jobs', icon: Briefcase },
  { label: 'My Applications', href: '/student/applications', icon: FileText },
  { label: 'Profile', href: '/student/profile', icon: User },
]

export interface CommonSidebarProps {
  items?: NavItem[]
  brandTitle?: string
  homeHref?: string
  className?: string
  footerAction?: React.ReactNode
}

export default function Sidebar({
  items,
  homeHref = '/',
  className,
  footerAction,
}: CommonSidebarProps) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const router = useRouter()
  const queryClient = useContext(QueryClientContext)
  const currentPath = usePathname()
  const pathname = currentPath || ''
  const { user } = useAuth()

  const handleLogout = async () => {
    if (isLoggingOut) return
    setIsLoggingOut(true)
    try {
      const result = await authClient.signOut()
      if (result && typeof result === 'object' && 'error' in result && result.error) {
        await fetch('/api/auth/sign-out', { method: 'POST', credentials: 'include' }).catch(
          () => undefined,
        )
      }
    } catch {
      // Ensure auth cookies are cleared even if authClient.signOut() throws
      await fetch('/api/auth/sign-out', { method: 'POST', credentials: 'include' }).catch(
        () => undefined,
      )
    } finally {
      queryClient?.clear()
      setMobileOpen(false)
      router.push('/login')
      router.refresh?.()
    }
  }

  const isClubAdmin = user?.roles?.includes('club_admin') ?? false
  const isCoreAdmin = user?.roles?.includes('core_admin') ?? false

  const navItems = useMemo(() => {
    if (items) return items
    const list = [...DEFAULT_STUDENT_NAV]
    if (isClubAdmin) {
      list.push({ label: 'Student Admin', href: '/student-admin/members', icon: Users })
    }
    if (isCoreAdmin) {
      list.push({ label: 'Super Admin', href: '/admin', icon: ShieldCheck })
    }
    return list
  }, [items, isClubAdmin, isCoreAdmin])

  const activeHref = useMemo(() => {
    const exactMatch = navItems.find((item) => pathname === item.href)
    if (exactMatch) return exactMatch.href

    const prefixMatches = navItems
      .filter((item) => {
        if (item.href === '/') return false
        if (pathname.startsWith(item.href + '/') || pathname === item.href) return true
        if (item.href.startsWith('/student-admin') && pathname.startsWith('/student-admin')) {
          return true
        }
        return false
      })
      .sort((a, b) => b.href.length - a.href.length)

    return prefixMatches[0]?.href ?? null
  }, [navItems, pathname])

  return (
    <>
      {/* Mobile Menu Trigger Button */}
      <div className="lg:hidden fixed top-3.5 left-3.5 z-50">
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          onClick={() => setMobileOpen(true)}
          aria-label="Open navigation menu"
        >
          <Menu className="w-4 h-4 text-text-main" />
        </Button>
      </div>

      {/* Mobile Backdrop Overlay */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-action-dark/30 backdrop-blur-xs z-40 transition-opacity"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar Panel */}
      <aside
        className={cn(
          'fixed left-0 top-0 z-50 flex flex-col w-64 min-h-screen bg-card border-r border-border-subtle transition-transform duration-200 ease-in-out lg:translate-x-0 lg:z-30',
          mobileOpen ? 'translate-x-0' : '-translate-x-full',
          className,
        )}
        aria-label="Main navigation"
      >
        {/* Brand Logo Header */}
        <div className="flex h-16 items-center justify-between px-6 border-b border-border-subtle shrink-0">
          <BrandLogo href={homeHref} size="default" />

          <div className="lg:hidden">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation menu"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Navigation List */}
        <nav className="flex-1 px-3 py-4 space-y-1" aria-label="Sidebar navigation">
          <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-text-muted">
            Menu
          </p>
          <ul className="space-y-1" role="list">
            {navItems.map((item) => {
              const isActive = activeHref === item.href
              const IconComp = item.icon
              return (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    aria-current={isActive ? 'page' : undefined}
                    className={cn(
                      'w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm transition-all duration-150',
                      isActive
                        ? 'text-brand-dark bg-brand-light font-semibold shadow-xs'
                        : 'text-text-muted hover:bg-page hover:text-text-main font-medium',
                    )}
                  >
                    <IconComp
                      className={cn(
                        'w-4 h-4 shrink-0 transition-colors',
                        isActive ? 'text-brand-dark' : 'text-text-muted',
                      )}
                    />
                    <span className="truncate">{item.label}</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>

        {/* Bottom Helper Section */}
        <div className="p-3 border-t border-border-subtle shrink-0">
          <ContactHelpLink
            label="Help & Support"
            placement="top"
            className="w-full gap-2.5 px-3.5 py-2.5 rounded-xl hover:bg-page"
          />
          {footerAction ?? (
            <button
              type="button"
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-rose-600 hover:text-rose-700 hover:bg-rose-50 transition-colors active:scale-95 cursor-pointer mt-1 disabled:opacity-50"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span>{isLoggingOut ? 'Logging out...' : 'Logout'}</span>
            </button>
          )}
        </div>
      </aside>
    </>
  )
}
