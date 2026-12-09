'use client'

import Link from 'next/link'
import type { PointerEvent } from 'react'
import { ArrowRight, Clock, FileQuestion, MinusCircle, Trophy } from 'lucide-react'
import { formatDuration, formatMarks } from '@/lib/exams/scoring'
import { CATEGORY_LABELS, EXAM_TYPE_LABELS, SECTION_LABELS, type ExamSummary } from '@/lib/exams/types'

export function ExamCard({ exam }: { exam: ExamSummary }) {
  const badge = exam.category === 'admission' && exam.section ? `${SECTION_LABELS[exam.section] ?? exam.section} Admission` : CATEGORY_LABELS[exam.category]
  const topic = [exam.subject, exam.chapter].filter(Boolean).join(' / ')
  const track = (e: PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`)
    e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`)
  }
  return (
    <article
      onPointerMove={track}
      className="fa-spotlight group flex h-full flex-col gap-5 rounded-xl border border-border bg-card p-5 transition-[transform,border-color,box-shadow] duration-300 ease-[var(--ease-out)] hover:-translate-y-1 hover:border-gold/30 hover:shadow-2xl hover:shadow-black/40"
    >
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
          <span className="rounded-md bg-primary/15 px-2 py-1 text-primary">{badge}</span>
          <span className="rounded-md bg-secondary px-2 py-1 text-secondary-foreground">{EXAM_TYPE_LABELS[exam.examType]}</span>
        </div>
        <h3 className="text-lg font-bold leading-snug text-balance">{exam.title}</h3>
        {topic && <p className="text-sm text-muted-foreground">{topic}</p>}
      </div>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
        <Stat icon={<FileQuestion aria-hidden="true" />} label="Questions" value={String(exam.questionCount)} />
        <Stat icon={<Clock aria-hidden="true" />} label="Duration" value={formatDuration(exam.durationSeconds)} />
        <Stat icon={<Trophy aria-hidden="true" />} label="Total marks" value={formatMarks(exam.totalMarks)} />
        <Stat icon={<MinusCircle aria-hidden="true" />} label="Negative" value={exam.negativeMarks ? `-${exam.negativeMarks.toFixed(2)} / wrong` : 'None'} />
      </dl>

      <Link
        href={`/exam/${exam.slug}`}
        className="mt-auto inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-[background-color,transform] hover:bg-primary/85 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        Start Exam
        <span className="sr-only">: {exam.title}</span>
        <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
      </Link>
    </article>
  )
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-gold [&_svg]:size-4">{icon}</span>
      <div className="flex flex-col">
        <dt className="text-xs text-muted-foreground">{label}</dt>
        <dd className="font-semibold tabular-nums">{value}</dd>
      </div>
    </div>
  )
}
