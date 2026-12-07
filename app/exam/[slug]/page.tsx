import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ExamRunner } from '@/components/exam/exam-runner'
import { getExamForTaking } from '@/lib/exams/data'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const exam = await getExamForTaking(slug)
  return { title: exam ? `${exam.title} | Exam Arena` : 'Exam not found | Exam Arena' }
}

export default async function ExamPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const exam = await getExamForTaking(slug)
  if (!exam || exam.questions.length === 0) notFound()
  return <ExamRunner exam={exam} />
}
