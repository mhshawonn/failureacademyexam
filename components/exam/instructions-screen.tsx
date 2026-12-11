'use client'

import { useId, useState, type CSSProperties } from 'react'
import Link from 'next/link'
import { ArrowLeft, Play, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { SiteHeader } from '@/components/site-header'
import { formatDuration, formatMarks } from '@/lib/exams/scoring'
import { CATEGORY_LABELS, EXAM_TYPE_LABELS, SECTION_LABELS, type ExamForTaking } from '@/lib/exams/types'

export function InstructionsScreen({
  exam,
  backHref,
  backLabel,
  canResume,
  onStart,
  onResume,
}: {
  exam: ExamForTaking
  backHref: string
  backLabel: string
  canResume: boolean
  onStart: () => void
  onResume: () => void
}) {
  const [agreed, setAgreed] = useState(false)
  const checkboxId = useId()
  const neg = exam.negativeMarks
  const rules = [
    `Each correct answer earns ${formatMarks(exam.positiveMarks)} mark${exam.positiveMarks === 1 ? '' : 's'} unless a question states otherwise.`,
    neg > 0 ? `Each wrong answer deducts ${neg.toFixed(2)} marks. Unanswered questions score zero.` : 'There is no negative marking. Unanswered questions score zero.',
    'The timer starts when you press Start Exam. The exam submits automatically when time runs out.',
    'You can move between questions freely, change or clear answers, and mark questions for review.',
    'If the page reloads, your answers and remaining time are restored on this device.',
    'Results are shown only to you and are not stored.',
    ...exam.instructions,
  ]
  const context = exam.category === 'admission' && exam.section ? `${SECTION_LABELS[exam.section] ?? exam.section} Admission` : CATEGORY_LABELS[exam.category]

  return (
    <div className="min-h-dvh">
      <SiteHeader />
      <main className="mx-auto flex max-w-3xl flex-col gap-8 px-4 py-10 md:px-6">
        <Link href={backHref} className="inline-flex items-center gap-2 self-start text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" aria-hidden="true" />
          {backLabel}
        </Link>

        <header className="fa-rise flex flex-col gap-3">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-gold">
            {context} · {EXAM_TYPE_LABELS[exam.examType]}
          </p>
          <h1 className="text-3xl font-extrabold leading-tight text-balance md:text-4xl">{exam.title}</h1>
          {exam.description && <p className="leading-relaxed text-muted-foreground text-pretty">{exam.description}</p>}
        </header>

        <dl style={{ '--delay': '80ms' } as CSSProperties} className="fa-rise grid grid-cols-2 overflow-hidden rounded-xl border border-border bg-card sm:grid-cols-4">
          {[
            ['Questions', String(exam.questions.length)],
            ['Maximum marks', formatMarks(exam.totalMarks)],
            ['Duration', formatDuration(exam.durationSeconds)],
            ['Per wrong answer', neg > 0 ? `-${neg.toFixed(2)}` : 'None'],
          ].map(([label, value]) => (
            <div key={label} className="flex flex-col gap-1 border-border p-4 not-last:border-r max-sm:nth-[2]:border-r-0 max-sm:nth-[-n+2]:border-b">
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className="text-xl font-bold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>

        <section aria-labelledby="rules-heading" style={{ '--delay': '160ms' } as CSSProperties} className="fa-rise flex flex-col gap-3">
          <h2 id="rules-heading" className="text-lg font-bold">
            Before you begin
          </h2>
          <ol className="flex flex-col gap-2">
            {rules.map((rule, i) => (
              <li key={i} className="flex gap-3 leading-relaxed">
                <span aria-hidden="true" className="mt-2.5 size-1.5 shrink-0 rounded-full bg-gold" />
                <span className="text-pretty">{rule}</span>
              </li>
            ))}
          </ol>
        </section>

        <div style={{ '--delay': '240ms' } as CSSProperties} className="fa-rise flex flex-col gap-4 rounded-xl border border-border bg-card p-5">
          <label htmlFor={checkboxId} className="flex cursor-pointer items-start gap-3 leading-relaxed">
            <Checkbox id={checkboxId} checked={agreed} onCheckedChange={(v) => setAgreed(v === true)} className="mt-1" />
            <span>I have read the instructions and I am ready to start.</span>
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button size="lg" className="h-11 px-5 text-base font-semibold" disabled={!agreed} onClick={onStart}>
              <Play aria-hidden="true" />
              Start Exam
            </Button>
            {canResume && (
              <Button size="lg" variant="outline" className="h-11 px-5 text-base" onClick={onResume}>
                <RotateCcw aria-hidden="true" />
                Resume previous attempt
              </Button>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
