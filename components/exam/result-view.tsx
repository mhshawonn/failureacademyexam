'use client'

import Link from 'next/link'
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { ArrowLeft, Check, ListChecks, RotateCcw, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { SiteHeader } from '@/components/site-header'
import { formatMarks } from '@/lib/exams/scoring'
import type { ExamForTaking, ExamResult, ReviewStatus } from '@/lib/exams/types'
import { cn } from '@/lib/utils'
import { BilingualText } from './math-text'
import { QuestionAssets } from './question-view'

type Filter = 'all' | ReviewStatus

const STATUS_META: Record<ReviewStatus, { label: string; className: string }> = {
  correct: { label: 'Correct', className: 'bg-success/15 text-success' },
  incorrect: { label: 'Incorrect', className: 'bg-primary/15 text-primary' },
  unanswered: { label: 'Unanswered', className: 'bg-secondary text-muted-foreground' },
}

export function ResultView({ exam, backHref, result, onRetake }: { exam: ExamForTaking; backHref: string; result: ExamResult; onRetake: () => void }) {
  const [filter, setFilter] = useState<Filter>('all')
  const reviewRef = useRef<HTMLElement>(null)
  const reviewById = useMemo(() => new Map(result.review.map((r) => [r.questionId, r])), [result.review])
  const percent = result.totalMarks ? Math.max(0, (result.score / result.totalMarks) * 100) : 0

  const items = exam.questions
    .map((q, i) => ({ q, i, r: reviewById.get(q.id) }))
    .filter((x) => x.r && (filter === 'all' || x.r.status === filter))

  const stats = [
    { label: 'Correct', value: String(result.correct), tone: 'text-success' },
    { label: 'Incorrect', value: String(result.incorrect), tone: 'text-primary' },
    { label: 'Unanswered', value: String(result.unanswered), tone: 'text-foreground' },
    { label: 'Accuracy', value: `${result.accuracy}%`, tone: 'text-gold' },
    { label: 'Marks earned', value: `+${formatMarks(result.positiveTotal)}`, tone: 'text-foreground' },
    { label: 'Negative deducted', value: result.negativeTotal ? `-${formatMarks(result.negativeTotal)}` : '0', tone: 'text-primary' },
  ]

  return (
    <div className="min-h-dvh">
      <SiteHeader />
      <main className="mx-auto flex max-w-4xl flex-col gap-10 px-4 py-10 md:px-6">
        <section aria-labelledby="result-heading" className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-gold">Result</p>
            <h1 id="result-heading" className="text-2xl font-extrabold text-balance md:text-3xl">
              {exam.title}
            </h1>
          </div>

          <div className="flex flex-col gap-6 rounded-2xl border border-border bg-card p-6 md:flex-row md:items-center md:p-8">
            <div className="flex flex-col gap-1">
              <p className="text-sm text-muted-foreground">Final score</p>
              <p className="font-mono text-6xl font-extrabold tabular-nums md:text-7xl">
                <span className={result.score < 0 ? 'text-primary' : 'text-foreground'}>
                  <CountTo value={result.score} />
                </span>
                <span className="text-2xl text-muted-foreground md:text-3xl"> / {formatMarks(result.totalMarks)}</span>
              </p>
              {result.negativeMarks > 0 && (
                <p className="text-sm text-muted-foreground">
                  {formatMarks(result.positiveTotal)} earned − {result.incorrect} × {result.negativeMarks.toFixed(2)} negative
                </p>
              )}
            </div>
            <div className="flex flex-1 flex-col gap-2 md:pl-8">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Score percentage</span>
                <span className="font-semibold tabular-nums">{percent.toFixed(1)}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-secondary" aria-hidden="true">
                <div className="fa-grow-x h-full rounded-full bg-gold" style={{ width: `${Math.min(100, percent)}%`, '--delay': '200ms' } as CSSProperties} />
              </div>
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {stats.map((s, i) => (
              <div key={s.label} style={{ '--delay': `${300 + i * 60}ms` } as CSSProperties} className="fa-rise flex flex-col gap-1 rounded-xl border border-border bg-card p-4">
                <dt className="text-xs text-muted-foreground">{s.label}</dt>
                <dd className={cn('text-2xl font-bold tabular-nums', s.tone)}>{s.value}</dd>
              </div>
            ))}
          </dl>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button size="lg" className="h-11 px-5 font-semibold" onClick={() => reviewRef.current?.scrollIntoView({ behavior: 'smooth' })}>
              <ListChecks aria-hidden="true" />
              Review All Questions
            </Button>
            <Button size="lg" variant="outline" className="h-11 px-5" onClick={onRetake}>
              <RotateCcw aria-hidden="true" />
              Retake Exam
            </Button>
            <Link href={backHref} className="inline-flex h-11 items-center justify-center gap-2 rounded-lg px-5 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground">
              <ArrowLeft className="size-4" aria-hidden="true" />
              Back to exam list
            </Link>
          </div>
        </section>

        <section ref={reviewRef} aria-labelledby="review-heading" className="flex scroll-mt-6 flex-col gap-5">
          <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
            <h2 id="review-heading" className="text-xl font-bold">
              Answer review
            </h2>
            <div role="group" aria-label="Filter questions" className="flex flex-wrap gap-1.5">
              {(['all', 'correct', 'incorrect', 'unanswered'] as Filter[]).map((f) => {
                const count = f === 'all' ? result.review.length : result.review.filter((r) => r.status === f).length
                return (
                  <button
                    key={f}
                    type="button"
                    aria-pressed={filter === f}
                    onClick={() => setFilter(f)}
                    className={cn(
                      'rounded-lg border px-3 py-1.5 text-sm capitalize transition-colors focus-visible:outline-2 focus-visible:outline-ring',
                      filter === f ? 'border-gold/60 bg-gold/10 text-gold' : 'border-border text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {f} <span className="tabular-nums">({count})</span>
                  </button>
                )
              })}
            </div>
          </div>

          {items.length === 0 ? (
            <p className="py-8 text-center text-muted-foreground">No questions in this group.</p>
          ) : (
            <ol className="flex flex-col gap-4">
              {items.map(({ q, i, r }) => (
                <li key={q.id} className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="font-semibold text-gold">Question {i + 1}</span>
                    <span className="flex items-center gap-2">
                      <span className={cn('rounded-md px-2 py-0.5 text-xs font-semibold', STATUS_META[r!.status].className)}>{STATUS_META[r!.status].label}</span>
                      <span className="tabular-nums text-muted-foreground">
                        {r!.marksAwarded > 0 ? '+' : ''}
                        {formatMarks(r!.marksAwarded)}
                      </span>
                    </span>
                  </div>
                  <div className="font-semibold leading-relaxed">
                    <BilingualText bn={q.questionBn} en={q.questionEn} secondaryClassName="font-normal" />
                  </div>
                  <QuestionAssets question={q} />
                  <ul className="flex flex-col gap-2">
                    {q.options.map((opt, oi) => {
                      const isCorrect = opt.id === r!.correctAnswer
                      const isSelected = opt.id === r!.selected
                      return (
                        <li
                          key={opt.id}
                          className={cn(
                            'flex items-start gap-3 rounded-lg border px-3 py-2.5 text-sm leading-relaxed',
                            isCorrect ? 'border-success/60 bg-success/10' : isSelected ? 'border-primary/60 bg-primary/10' : 'border-border',
                          )}
                        >
                          <span className="mt-0.5 font-bold text-muted-foreground">{String.fromCharCode(65 + oi)}.</span>
                          <span className="flex-1">
                            <BilingualText bn={opt.bn} en={opt.en} />
                          </span>
                          {isCorrect && (
                            <span className="flex items-center gap-1 text-xs font-semibold text-success">
                              <Check className="size-4" aria-hidden="true" />
                              {isSelected ? 'Your answer' : 'Correct answer'}
                            </span>
                          )}
                          {isSelected && !isCorrect && (
                            <span className="flex items-center gap-1 text-xs font-semibold text-primary">
                              <X className="size-4" aria-hidden="true" />
                              Your answer
                            </span>
                          )}
                        </li>
                      )
                    })}
                  </ul>
                  {(r!.explanationBn || r!.explanationEn) && (
                    <div className="flex flex-col gap-1 rounded-lg bg-secondary/60 p-4 text-sm leading-relaxed">
                      <p className="text-xs font-semibold uppercase tracking-wider text-gold">Explanation</p>
                      <BilingualText bn={r!.explanationBn} en={r!.explanationEn} />
                    </div>
                  )}
                </li>
              ))}
            </ol>
          )}
        </section>
      </main>
    </div>
  )
}

/** Counts the final score up from zero once; the real value is announced immediately to screen readers. */
function CountTo({ value }: { value: number }) {
  const [shown, setShown] = useState(value)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let raf = 0
    const start = performance.now()
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / 900)
      setShown(Math.round(value * (1 - Math.pow(1 - p, 3)) * 100) / 100)
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value])
  return (
    <>
      <span aria-hidden="true">{formatMarks(shown)}</span>
      <span className="sr-only">{formatMarks(value)}</span>
    </>
  )
}
