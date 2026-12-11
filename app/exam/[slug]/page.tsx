import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ExamRunner } from '@/components/exam/exam-runner'
import { getSession, requireSession } from '@/lib/auth/session'
import { getExamForTaking } from '@/lib/exams/data'
import { isLevel, subjectFor } from '@/lib/exams/subjects'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const session = await getSession()
  const exam = session ? await getExamForTaking(slug, session.section) : null
  return { title: exam ? `${exam.title} | Exam Arena` : 'Exam Arena', robots: { index: false } }
}

export default async function ExamPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const session = await requireSession(`/exam/${encodeURIComponent(slug)}`)
  // Scoped to the session's section: another section's exam is indistinguishable from a missing one.
  const exam = await getExamForTaking(slug, session.section)
  if (!exam || exam.questions.length === 0) notFound()

  const level = session.section
  if (!isLevel(level)) return <ExamRunner exam={exam} />

  // SSC / HSC: same engine, black × crimson theme, and "back" returns to the exam's subject.
  const subject = subjectFor(level, exam.subject)
  return (
    <div className="fa-noir">
      <ExamRunner exam={exam} backHref={`/portal/${level}/mcq/${subject.key}`} backLabel={subject.name} />
    </div>
  )
}
