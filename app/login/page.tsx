import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ArrowLeft, ShieldCheck } from 'lucide-react'
import { LoginForm } from '@/components/auth/login-form'
import { BrandMark } from '@/components/site-header'
import { getSession } from '@/lib/auth/session'
import { portalPath } from '@/lib/auth/sections'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Log in | Exam Arena', robots: { index: false } }

const NOTICES: Record<string, string> = {
  expired: 'Your session has expired. Please log in again.',
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; reason?: string }> }) {
  const session = await getSession()
  if (session) redirect(portalPath(session.section))
  const { next, reason } = await searchParams
  const safeNext = typeof next === 'string' && next.startsWith('/') && !next.startsWith('//') ? next.slice(0, 200) : undefined

  return (
    <div className="relative isolate flex min-h-dvh flex-col overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute left-1/2 top-[-25%] h-[70vh] w-[70vw] -translate-x-1/2 rounded-full bg-primary/14 blur-[120px]" />
        <div className="fa-floor absolute inset-x-[-20%] top-[60%] h-[60vh] opacity-50" />
      </div>
      <div aria-hidden="true" className="fa-grain pointer-events-none fixed inset-0 z-50" />

      <header className="mx-auto flex h-[4.5rem] w-full max-w-6xl items-center justify-between px-4 md:px-6">
        <BrandMark />
        <Link href="/" className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground">
          <ArrowLeft className="size-4" aria-hidden="true" />
          Home
        </Link>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="fa-rise w-full max-w-md">
          <div className="mb-8 flex flex-col items-center gap-3 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.32em] text-gold">Failure Academy</p>
            <h1 className="text-4xl font-extrabold uppercase tracking-[-0.02em] sm:text-5xl">
              Exam <span className="text-primary">Arena</span>
            </h1>
            <p className="text-muted-foreground">Log in with your section account to enter your examination portal.</p>
          </div>

          <div className="rounded-2xl border border-border bg-card/80 p-6 shadow-2xl shadow-black/40 backdrop-blur-sm sm:p-8">
            <LoginForm next={safeNext} notice={reason ? NOTICES[reason] : undefined} />
          </div>

          <p className="mt-6 flex items-center justify-center gap-2 text-center text-xs text-muted-foreground">
            <ShieldCheck className="size-4 text-gold" aria-hidden="true" />
            Accounts are issued by Failure Academy. There is no public sign-up.
          </p>
        </div>
      </main>
    </div>
  )
}
