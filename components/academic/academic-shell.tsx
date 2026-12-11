import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import { PortalBar } from '@/components/portal/portal-header'
import { SiteFooter } from '@/components/site-footer'
import type { SectionMeta } from '@/lib/auth/sections'

export interface Crumb {
  label: string
  href?: string
}

/** SSC / HSC portal frame: black × crimson theme, portal bar, breadcrumb trail. */
export function AcademicShell({ section, crumbs, children }: { section: SectionMeta; crumbs: Crumb[]; children: React.ReactNode }) {
  return (
    <div className="fa-noir flex min-h-dvh flex-col bg-background">
      <PortalBar section={section} />
      <main className="flex-1">
        {crumbs.length > 1 && (
          <nav aria-label="Breadcrumb" className="border-b border-border">
            <ol className="mx-auto flex max-w-6xl items-center gap-1.5 overflow-x-auto whitespace-nowrap px-4 py-3 text-sm md:px-6 [scrollbar-width:none]">
              {crumbs.map((c, i) => {
                const last = i === crumbs.length - 1
                return (
                  <li key={i} className="flex items-center gap-1.5">
                    {i > 0 && <ChevronRight className="size-3.5 shrink-0 text-[#555]" aria-hidden="true" />}
                    {c.href && !last ? (
                      <Link href={c.href} className="rounded text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                        {c.label}
                      </Link>
                    ) : (
                      <span aria-current={last ? 'page' : undefined} className="font-semibold text-foreground">
                        {c.label}
                      </span>
                    )}
                  </li>
                )
              })}
            </ol>
          </nav>
        )}
        {children}
      </main>
      <SiteFooter />
    </div>
  )
}

/** Page heading used across the SSC / HSC screens. */
export function AcademicHeading({ eyebrow, title, subtitle, children }: { eyebrow: string; title: React.ReactNode; subtitle?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <section className="relative isolate overflow-hidden border-b border-border">
      <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-[-60%] -z-10 h-[50vh] w-[70vw] -translate-x-1/2 rounded-full bg-primary/12 blur-[110px]" />
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 pb-10 pt-10 md:px-6 md:pb-14 md:pt-14">
        <Eyebrow className="fa-rise">{eyebrow}</Eyebrow>
        <h1 className="fa-rise text-3xl font-extrabold leading-tight tracking-[-0.02em] text-balance sm:text-4xl md:text-5xl" style={{ '--delay': '80ms' } as React.CSSProperties}>
          {title}
        </h1>
        {subtitle && (
          <p className="fa-rise max-w-2xl text-base leading-relaxed text-muted-foreground text-pretty" style={{ '--delay': '140ms' } as React.CSSProperties}>
            {subtitle}
          </p>
        )}
        {children}
      </div>
    </section>
  )
}

/** Honest empty state: no placeholder cards, no invented counts. */
export function EmptyState({ title, body }: { title: string; body?: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-[#292929] bg-[#111111] px-6 py-16 text-center">
      <p className="text-lg font-semibold">{title}</p>
      {body && <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">{body}</p>}
    </div>
  )
}

const BENGALI = /[\u0980-\u09FF]/

/**
 * Small caps-style label. Letter-spacing is applied to Latin runs only:
 * tracking splits Bengali conjuncts (যুক্তাক্ষর) apart.
 */
export function Eyebrow({ children, className = '' }: { children: string; className?: string }) {
  const parts = children.split(/([\u0980-\u09FF][\u0980-\u09FF\s:০-৯]*)/).filter(Boolean)
  return (
    <p className={`text-xs font-semibold uppercase text-[#e5354f] ${className}`}>
      {parts.map((p, i) => (
        <span key={i} className={BENGALI.test(p) ? 'text-[13px] tracking-normal' : 'tracking-[0.28em]'}>
          {p}
        </span>
      ))}
    </p>
  )
}
