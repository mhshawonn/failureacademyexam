import { ExamBrowser } from '@/components/home/exam-browser'
import { Hero } from '@/components/home/hero'
import { HomeHeader } from '@/components/home/home-header'
import { HowItWorks } from '@/components/home/how-it-works'
import { Manifesto } from '@/components/home/manifesto'
import { StatsStrip } from '@/components/home/stats-strip'
import { Reveal } from '@/components/motion/reveal'
import { SmoothScroll } from '@/components/motion/smooth-scroll'
import { ClosingCta, SiteFooter } from '@/components/site-footer'
import { getPublishedExams } from '@/lib/exams/data'

export const dynamic = 'force-dynamic'

export default async function HomePage() {
  const exams = await getPublishedExams()
  const questionCount = exams.reduce((s, e) => s + e.questionCount, 0)
  const seconds = exams.reduce((s, e) => s + e.durationSeconds, 0)
  const subjects = new Set(exams.map((e) => e.subject).filter(Boolean)).size

  return (
    <SmoothScroll>
      <div className="relative min-h-dvh">
        <div aria-hidden="true" className="fa-grain fixed inset-0 z-50" />
        <HomeHeader />
        <main>
          <Hero examCount={exams.length} />
          <StatsStrip
            stats={[
              { value: exams.length, label: 'Timed exams' },
              { value: questionCount, label: 'Questions with explanations' },
              { value: questionCount ? Math.round(seconds / questionCount) : 0, suffix: 's', label: 'Per question, on the clock' },
              { value: subjects, label: 'Subjects covered' },
            ]}
          />
          <section id="exams" aria-label="Exams" className="scroll-mt-20">
            <div className="mx-auto flex max-w-6xl flex-col gap-10 px-4 py-24 md:px-6 md:py-28">
              <Reveal className="flex max-w-2xl flex-col gap-4">
                <p className="text-xs font-semibold uppercase tracking-[0.28em] text-gold">The exam hall</p>
                <h2 className="text-4xl font-extrabold tracking-[-0.03em] text-balance md:text-5xl">Choose your paper.</h2>
              </Reveal>
              <ExamBrowser exams={exams} />
            </div>
          </section>
          <Manifesto />
          <HowItWorks />
          <ClosingCta />
        </main>
        <SiteFooter />
      </div>
    </SmoothScroll>
  )
}
