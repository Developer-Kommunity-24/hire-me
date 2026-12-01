import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import {
  buildSocialMetadata,
  getMetadataBase,
  SITE_DESCRIPTION,
  SITE_TITLE,
} from '@/lib/site-metadata'
import { Providers } from './providers'
import './globals.css'

export const metadata: Metadata = {
  metadataBase: getMetadataBase(),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  ...buildSocialMetadata(),
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased font-sans bg-white text-text-main min-h-screen flex flex-col">
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
