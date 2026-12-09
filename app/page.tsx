import { Greeting } from '@/components/home/greeting'
import { Hero } from '@/components/home/hero'
import { HomeHeader } from '@/components/home/home-header'
import { HowItWorks } from '@/components/home/how-it-works'
import { Manifesto } from '@/components/home/manifesto'
import { PenCursor } from '@/components/home/pen-cursor'
import { SectionCards } from '@/components/home/section-cards'
import { StatsStrip } from '@/components/home/stats-strip'
import { Reveal } from '@/components/motion/reveal'
import { SmoothScroll } from '@/components/motion/smooth-scroll'
import { ClosingCta, SiteFooter } from '@/components/site-footer'
import { getSession } from '@/lib/auth/session'
import { portalPath } from '@/lib/auth/sections'
import { getPublicOverviewCached } from '@/lib/exams/data'

export const dynamic = 'force-dynamic'

export default async function HomePage() {
  // Public page: aggregate counts only. Exam lists live behind login in /portal/<section>.
  const [overview, session] = await Promise.all([getPublicOverviewCached(), getSession()])

  return (
    <SmoothScroll>
      <div className="fa-noir relative min-h-dvh">
        <div aria-hidden="true" className="fa-grain fixed inset-0 z-50" />
        <HomeHeader portalHref={session ? portalPath(session.section) : null} />
        <main>
          <Hero examCount={overview.exams} />
          <StatsStrip
            stats={[
              { value: overview.exams, label: 'Timed exams' },
              { value: overview.questions, label: 'Questions with explanations' },
              { value: overview.secondsPerQuestion, suffix: 's', label: 'Per question, on the clock' },
              { value: overview.subjects, label: 'Subjects covered' },
            ]}
          />
          <section id="exams" aria-label="Exams" className="scroll-mt-20">
            <div className="mx-auto flex max-w-6xl flex-col gap-10 px-4 py-24 md:px-6 md:py-28">
              <Reveal className="flex max-w-2xl flex-col gap-4">
                <p className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.28em] text-muted-foreground"><span className="h-px w-8 bg-primary" aria-hidden="true" />The exam hall</p>
                <h2 className="text-4xl font-extrabold tracking-[-0.03em] text-balance md:text-5xl">Choose your section.</h2>
              </Reveal>
              <SectionCards counts={overview.bySection} signedIn={session?.section ?? null} />
            </div>
          </section>
          <Manifesto />
          <HowItWorks />
          <ClosingCta />
        </main>
        <SiteFooter />
        <Greeting />
        <PenCursor />
      </div>
    </SmoothScroll>
  )
}
