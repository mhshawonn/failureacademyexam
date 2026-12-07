import Link from 'next/link'
import { SiteHeader } from '@/components/site-header'

export default function NotFound() {
  return (
    <div className="min-h-dvh">
      <SiteHeader />
      <main className="mx-auto flex max-w-xl flex-col items-start gap-4 px-4 py-20 md:px-6">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-gold">404</p>
        <h1 className="text-3xl font-extrabold text-balance">This exam is not available</h1>
        <p className="leading-relaxed text-muted-foreground">It may have been unpublished or the link is incorrect.</p>
        <Link href="/" className="inline-flex h-10 items-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/85">
          Back to exams
        </Link>
      </main>
    </div>
  )
}
