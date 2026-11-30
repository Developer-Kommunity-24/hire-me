import Link from 'next/link'
import { Globe } from 'lucide-react'

const footerLinks = [
  { label: 'ABOUT US', href: '/about' },
  { label: 'CONTACT', href: '/contact' },
  { label: 'PRIVACY POLICY', href: '/privacy' },
  { label: 'TERMS OF SERVICE', href: '/terms' },
]

export default function Footer() {
  return (
    <footer className="border-t border-border-subtle bg-card py-4 px-5" role="contentinfo">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-sm text-text-muted text-center sm:text-left">
          <Globe className="w-4 h-4 shrink-0" />
          <small className="font-medium">© 2026 Hire Me PLATFORM. ALL RIGHTS RESERVED.</small>
        </div>
        <nav aria-label="Footer navigation">
          <ul className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2" role="list">
            {footerLinks.map((link) => (
              <li key={link.label}>
                <Link
                  href={link.href}
                  className="text-sm text-text-muted hover:text-text-main transition-colors duration-150 font-medium"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  )
}
