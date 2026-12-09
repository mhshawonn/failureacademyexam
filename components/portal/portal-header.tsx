import { LogOut } from 'lucide-react'
import { logout } from '@/app/actions/auth'
import { BrandMark } from '@/components/site-header'
import type { SectionMeta } from '@/lib/auth/sections'

/** Sticky portal bar: brand, signed-in section, logout. */
export function PortalBar({ section }: { section: SectionMeta }) {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 md:px-6">
        <BrandMark />
        <div className="flex items-center gap-2 sm:gap-3">
          <span className="hidden items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-semibold sm:inline-flex">
            <span className="size-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
            {section.label} section
          </span>
          <form action={logout}>
            <button
              type="submit"
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-border px-3 text-sm font-medium text-muted-foreground transition-colors hover:border-primary/50 hover:bg-primary/10 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <LogOut className="size-4" aria-hidden="true" />
              Log out
            </button>
          </form>
        </div>
      </div>
    </header>
  )
}

/** Portal masthead. BUP + Varsity carry the joint Alma Mater × Failure Academy identity. */
export function PortalMasthead({ section, examCount }: { section: SectionMeta; examCount: number }) {
  return (
    <section aria-labelledby="portal-title" className="relative isolate overflow-hidden border-b border-border">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute left-1/2 top-[-40%] h-[60vh] w-[80vw] -translate-x-1/2 rounded-full bg-primary/14 blur-[120px]" />
        <div className="fa-floor absolute inset-x-[-20%] top-[55%] h-[60vh] opacity-60" />
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-b from-transparent to-background" />
      </div>

      <div className="mx-auto flex max-w-5xl flex-col items-center gap-6 px-4 pb-14 pt-12 text-center md:px-6 md:pb-20 md:pt-16">
        {section.cobranded ? (
          <>
            <p className="fa-rise flex w-full flex-col items-center gap-2 sm:flex-row sm:justify-center sm:gap-6" aria-label="Alma Mater and Failure Academy">
              <Wordmark>Alma Mater</Wordmark>
              <span aria-hidden="true" className="text-3xl font-light leading-none text-gold sm:text-4xl md:text-5xl">
                ×
              </span>
              <Wordmark>Failure Academy</Wordmark>
            </p>
            <p className="fa-rise flex items-center gap-4 text-xs font-semibold uppercase tracking-[0.5em] text-gold" style={{ '--delay': '120ms' } as React.CSSProperties}>
              <span className="h-px w-10 bg-gold/50 sm:w-16" aria-hidden="true" />
              Presents
              <span className="h-px w-10 bg-gold/50 sm:w-16" aria-hidden="true" />
            </p>
          </>
        ) : (
          <p className="fa-rise">
            <Wordmark>Failure Academy</Wordmark>
          </p>
        )}

        <h1
          id="portal-title"
          className="fa-rise text-[2.6rem] font-extrabold uppercase leading-[0.95] tracking-[-0.02em] text-balance sm:text-6xl md:text-7xl"
          style={{ '--delay': '220ms' } as React.CSSProperties}
        >
          Examination <span className="text-primary">Arena</span>
        </h1>

        {section.cobranded && (
          <p className="fa-rise text-base italic text-muted-foreground md:text-lg" style={{ '--delay': '300ms' } as React.CSSProperties}>
            Empowering Aspirants Through Excellence
          </p>
        )}

        <div className="fa-rise mt-2 flex flex-wrap items-center justify-center gap-3" style={{ '--delay': '380ms' } as React.CSSProperties}>
          <span className="inline-flex items-center gap-3 rounded-xl border border-primary/40 bg-primary/10 px-4 py-2">
            <span className="text-lg font-extrabold tracking-wide text-foreground">{section.label}</span>
            <span className="h-5 w-px bg-primary/40" aria-hidden="true" />
            <span className="text-sm text-muted-foreground">{section.fullName}</span>
          </span>
          <span className="rounded-xl border border-border bg-card px-4 py-2 text-sm tabular-nums text-muted-foreground">
            <span className="font-bold text-foreground">{examCount}</span> exam{examCount === 1 ? '' : 's'} available
          </span>
        </div>
      </div>
    </section>
  )
}

function Wordmark({ children }: { children: React.ReactNode }) {
  return <span className="text-xl font-extrabold uppercase tracking-[0.22em] text-foreground sm:text-2xl md:text-3xl">{children}</span>
}
