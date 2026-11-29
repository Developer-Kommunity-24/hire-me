import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { Providers } from './providers'
import './globals.css'

export const metadata: Metadata = {
  title: 'Hire Me - DK24 Community',
  description: 'Hire Me - Hiring platform for DK24 Community students and recruiters.',
  openGraph: {
    title: 'Hire Me - DK24 Community',
    description: 'Hire Me - Hiring platform for DK24 Community students and recruiters.',
    type: 'website',
    images: [
      {
        url: '/HIREMEog.webp',
        width: 1200,
        height: 630,
        alt: "DK24 Hire Me — Let's Work Together",
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Hire Me - DK24 Community',
    description: 'Hire Me - Hiring platform for DK24 Community students and recruiters.',
    images: ['/HIREMEog.webp'],
  },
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
