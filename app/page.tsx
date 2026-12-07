import { ExamBrowser } from '@/components/home/exam-browser'
import { SiteHeader } from '@/components/site-header'
import { getPublishedExams } from '@/lib/exams/data'

export const dynamic = 'force-dynamic'

export default async function HomePage() {
  const exams = await getPublishedExams()

  return (
    <div className="min-h-dvh">
      <SiteHeader />
      <main className="mx-auto flex max-w-6xl flex-col gap-10 px-4 py-10 md:px-6 md:py-14">
        <section className="flex flex-col gap-4">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-gold">Practice like it is the real hall</p>
          <h1 className="max-w-3xl text-4xl font-extrabold leading-tight tracking-tight text-balance md:text-6xl">
            Sit the exam. <span className="text-primary">Fail here</span>, not there.
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-muted-foreground text-pretty md:text-lg">
            Timed MCQ tests for BUP and Varsity admission, SSC and HSC. Real negative marking, a live question palette, and a full answer
            review the moment you submit.
          </p>
        </section>
        <ExamBrowser exams={exams} />
      </main>
    </div>
  )
}
