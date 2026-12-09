import Link from 'next/link'
import { ArrowRight, Lock } from 'lucide-react'
import { Reveal } from '@/components/motion/reveal'
import { portalPath, SECTION_IDS, SECTIONS, type SectionId } from '@/lib/auth/sections'

/**
 * Public view of the exam hall: the four sections and how much is in each.
 * Exam titles and content are only listed inside the signed-in portals.
 */
export function SectionCards({ counts, signedIn }: { counts: Record<SectionId, { exams: number; questions: number }>; signedIn: SectionId | null }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {SECTION_IDS.map((id, i) => {
        const s = SECTIONS[id]
        const c = counts[id]
        const mine = signedIn === id
        const href = mine ? portalPath(id) : signedIn ? null : `/login?next=${encodeURIComponent(portalPath(id))}`
        return (
          <Reveal as="li" key={id} delay={(i % 2) * 90}>
            <article className="group flex h-full flex-col gap-5 rounded-xl border border-border bg-card p-6 transition-[transform,border-color,box-shadow] duration-300 ease-[var(--ease-out)] hover:-translate-y-1 hover:border-gold/30 hover:shadow-2xl hover:shadow-black/40">
              <div className="flex items-start justify-between gap-4">
                <div className="flex flex-col gap-1">
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">{s.cobranded ? 'Alma Mater × Failure Academy' : 'Failure Academy'}</p>
                  <h3 className="text-3xl font-extrabold tracking-tight">{s.label}</h3>
                  <p className="text-sm text-muted-foreground">{s.fullName}</p>
                </div>
                <span className="rounded-md bg-primary/15 px-2 py-1 text-xs font-semibold tabular-nums text-primary">
                  {c.exams} exam{c.exams === 1 ? '' : 's'}
                </span>
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground">{s.blurb}</p>
              {href ? (
                <Link
                  href={href}
                  className="mt-auto inline-flex h-10 items-center justify-center gap-2 self-start rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-[background-color,transform] hover:bg-primary/85 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  {mine ? 'Enter your portal' : `Log in to ${s.label}`}
                  <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
                </Link>
              ) : (
                <p className="mt-auto inline-flex items-center gap-2 text-sm text-muted-foreground">
                  <Lock className="size-4" aria-hidden="true" />
                  Requires the {s.label} account
                </p>
              )}
            </article>
          </Reveal>
        )
      })}
    </ul>
  )
}
