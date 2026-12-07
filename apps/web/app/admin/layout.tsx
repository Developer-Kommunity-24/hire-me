'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ShieldCheck } from 'lucide-react'
import Header from '@/components/common/Header'
import Sidebar from '@/components/student-profile/Sidebar'
import Footer from '@/components/student-profile/Footer'
import { ProfileProvider } from '@/components/student-profile/ProfileContext'
import { useAuth } from '@/lib/hooks/use-auth'

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const { user, isLoading } = useAuth()

  const isCoreAdmin = user?.roles?.includes('core_admin') ?? false

  useEffect(() => {
    if (!isLoading && !user) {
      router.replace('/login')
    } else if (!isLoading && user && !isCoreAdmin) {
      router.replace('/student/jobs')
    }
  }, [user, isLoading, isCoreAdmin, router])

  if (isLoading || !user) {
    return null
  }

  if (!isLoading && user && !isCoreAdmin) {
    return (
      <div className="min-h-screen bg-page flex items-center justify-center p-4">
        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-xs max-w-md text-center">
          <ShieldCheck className="w-12 h-12 text-rose-500 mx-auto mb-3" />
          <h2 className="text-lg font-semibold text-gray-900 mb-2">Access Restricted</h2>
          <p className="text-sm text-gray-600 mb-4">
            You need Super Administrator (Core Admin) privileges to access this control portal.
          </p>
          <Link
            href="/student/jobs"
            className="inline-flex items-center px-4 py-2 bg-brand text-white rounded-lg text-sm font-medium hover:bg-brand-dark transition-colors"
          >
            Return to Job Feed
          </Link>
        </div>
      </div>
    )
  }

  return (
    <ProfileProvider>
      <div className="min-h-screen bg-page flex">
        <Sidebar />
        <div className="flex-1 lg:ml-64 flex flex-col min-h-screen min-w-0">
          <Header role="admin" />
          <main className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full flex-1 animate-fade-in">
            {children}
          </main>
          <Footer />
        </div>
      </div>
    </ProfileProvider>
  )
}
