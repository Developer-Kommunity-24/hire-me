import { Metadata } from 'next'
import { AppLayout } from '@/components/layout/AppLayout'
import { buildSocialMetadata } from '@/lib/site-metadata'
import { getJobServer } from './get-job'

interface Props {
  params: Promise<{ id: string }>
  children: React.ReactNode
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const job = await getJobServer(id)

  if (!job) {
    return {
      title: 'Job Not Found | Hire Me',
      description: 'The requested job posting could not be found.',
    }
  }

  const title = `${job.title} at ${job.company ?? 'Hire Me'}`
  const description = job.description
    ? job.description.slice(0, 160)
    : `Apply for the ${job.title} position at ${job.company ?? 'Hire Me by DK24'} (${job.location ?? 'Remote'}). Showcase your skills, get DK24 verified, and track your application.`

  return {
    title: `${title} | Hire Me`,
    description,
    ...buildSocialMetadata({
      title,
      description,
      type: 'article',
      url: `/jobs/${id}`,
    }),
  }
}

export default function JobLayout({ children }: { children: React.ReactNode }) {
  return <AppLayout>{children}</AppLayout>
}
