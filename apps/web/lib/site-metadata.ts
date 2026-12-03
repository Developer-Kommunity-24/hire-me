import type { Metadata } from 'next'

const FALLBACK_SITE_URL = 'http://localhost:3000'

/**
 * Resolves the canonical site origin for Next.js `metadataBase` so relative
 * Open Graph and Twitter URLs expand to absolute URLs.
 */
export function getMetadataBase(): URL {
  const rawUrl = process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_APP_URL
  if (!rawUrl) {
    return new URL(FALLBACK_SITE_URL)
  }

  try {
    return new URL(rawUrl)
  } catch {
    return new URL(FALLBACK_SITE_URL)
  }
}

export const SITE_NAME = 'Hire Me by DK24'
export const SITE_TITLE = 'Hire Me by DK24 | Showcase Skills, Get Verified & Get Hired'
export const SITE_DESCRIPTION =
  'Connect with teams hiring across the DK24 network. Showcase your skills, get verified, track applications, and find early-career talent.'

export const DEFAULT_OG_IMAGE = {
  url: '/og-image.png',
  width: 1200,
  height: 630,
  type: 'image/png',
  alt: 'Hire Me by DK24 — Get hired for what you build.',
}

/**
 * Builds consistent Open Graph and Twitter metadata so child routes do not
 * drop `og:site_name` or the default preview image.
 */
export function buildSocialMetadata({
  title = SITE_TITLE,
  description = SITE_DESCRIPTION,
  url = '/',
  type = 'website',
}: {
  title?: string
  description?: string
  url?: string
  type?: 'website' | 'article'
} = {}): Pick<Metadata, 'openGraph' | 'twitter'> {
  return {
    openGraph: {
      siteName: SITE_NAME,
      title,
      description,
      type,
      url,
      images: [DEFAULT_OG_IMAGE],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [DEFAULT_OG_IMAGE],
    },
  }
}
