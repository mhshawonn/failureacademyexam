'use client'

import { useEffect, useState } from 'react'
import { InstallApp } from '@/components/pwa/install-app'
import { BrandMark } from '@/components/site-header'
import { cn } from '@/lib/utils'

/** Sticky header: transparent over the hero, glass once the page scrolls. */
export function HomeHeader({ portalHref }: { portalHref: string | null }) {
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header
      className={cn(
        'sticky top-0 z-40 border-b transition-[background-color,border-color,backdrop-filter] duration-300',
        scrolled ? 'border-border bg-background/80 backdrop-blur-md' : 'border-transparent bg-transparent',
      )}
    >
      <div className="mx-auto flex h-[4.5rem] max-w-6xl items-center justify-between gap-6 px-4 md:px-6">
        <BrandMark />
        <nav aria-label="Main" className="flex items-center gap-1.5 text-sm">
          <a href="#exams" className="hidden rounded-lg px-3 py-2 text-muted-foreground transition-colors hover:text-foreground sm:block">
            Exams
          </a>
          <a href="#how-it-works" className="hidden rounded-lg px-3 py-2 text-muted-foreground transition-colors hover:text-foreground sm:block">
            How it works
          </a>
          <InstallApp />
          <a
            href={portalHref ?? '/login'}
            className="ml-1 inline-flex h-9 shrink-0 items-center whitespace-nowrap rounded-lg sm:ml-2 border border-gold/40 px-3.5 font-semibold text-gold transition-colors hover:bg-gold/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {portalHref ? 'My portal' : 'Log in'}
          </a>
        </nav>
      </div>
    </header>
  )
}
