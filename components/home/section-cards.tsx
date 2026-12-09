import Link from 'next/link'
import { ArrowRight, Lock } from 'lucide-react'
import { Reveal } from '@/components/motion/reveal'
import { portalPath, SECTION_IDS, SECTIONS, type SectionId } from '@/lib/auth/sections'
import { TiltCard } from './tilt-card'

/**
 * Public view of the exam hall: the four sections and how much is in each.
 * Exam titles and content are only listed inside the signed-in portals.
 */
export function SectionCards({ counts, signedIn }: { counts: Record<SectionId, { exams: number; questions: number }>; signedIn: SectionId | null }) {
  return (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {SECTION_IDS.map((id, i) => {
        const s = SECTIONS[id]
        const c = counts[id]
        const mine = signedIn === id
        const href = mine ? portalPath(id) : signedIn ? null : `/login?next=${encodeURIComponent(portalPath(id))}`
        return (
          <Reveal as="li" key={id} delay={i * 90} className="fa-card-enter">
            <TiltCard className="h-full">
              <article className="fa-card relative flex h-full min-h-[340px] flex-col overflow-hidden rounded-2xl border border-white/[0.07] bg-card p-6">
                {/* Depth layers */}
                <span aria-hidden="true" className="fa-card-mark fa-z-1">
                  {s.label}
                </span>
                <span aria-hidden="true" className="fa-card-glare" />
                <span aria-hidden="true" className="absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-primary/80 to-transparent" />

                <div className="fa-z-2 flex flex-col gap-3">
                  <p className="text-[10px] font-semibold uppercase leading-relaxed tracking-[0.22em] text-muted-foreground">
                    {s.cobranded ? (
                      <>
                        Alma Mater <span className="text-primary">×</span> Failure Academy
                      </>
                    ) : (
                      'Failure Academy'
                    )}
                  </p>
                  <h3 className="text-4xl font-extrabold tracking-[-0.03em] text-foreground">{s.label}</h3>
                  <p className="text-sm text-muted-foreground">{s.fullName}</p>
                </div>

                <div className="fa-z-3 mt-5 flex items-baseline gap-2">
                  <span className="text-3xl font-bold tabular-nums text-foreground">{c.exams}</span>
                  <span className="text-xs uppercase tracking-[0.18em] text-muted-foreground">exam{c.exams === 1 ? '' : 's'}</span>
                  {c.questions > 0 && <span className="ml-auto text-xs tabular-nums text-muted-foreground">{c.questions.toLocaleString('en-US')} Qs</span>}
                </div>

                <p className="fa-z-2 mt-4 text-sm leading-relaxed text-muted-foreground">{s.blurb}</p>

                <div className="fa-z-3 mt-auto pt-6">
                  {href ? (
                    <Link
                      href={href}
                      className="group/cta inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-[0_10px_30px_-10px_rgba(198,0,36,0.7)] transition-[background-color,transform] duration-200 hover:bg-[#A9001F] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                    >
                      {mine ? 'Enter your portal' : `Log in to ${s.label}`}
                      <ArrowRight className="size-4 transition-transform duration-200 group-hover/cta:translate-x-1" aria-hidden="true" />
                    </Link>
                  ) : (
                    <p className="inline-flex items-center gap-2 text-sm text-muted-foreground">
                      <Lock className="size-4" aria-hidden="true" />
                      Requires the {s.label} account
                    </p>
                  )}
                </div>
              </article>
            </TiltCard>
          </Reveal>
        )
      })}
    </ul>
  )
}
