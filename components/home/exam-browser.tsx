'use client'

import Link from 'next/link'
import { useMemo, useState, type CSSProperties, type PointerEvent } from 'react'
import { ArrowRight, Clock, FileQuestion, MinusCircle, Trophy } from 'lucide-react'
import { formatDuration, formatMarks } from '@/lib/exams/scoring'
import { CATEGORY_LABELS, EXAM_TYPE_LABELS, SECTION_LABELS, type ExamSummary } from '@/lib/exams/types'
import { cn } from '@/lib/utils'
import { Reveal } from '@/components/motion/reveal'

type FilterKey = 'all' | 'bup' | 'varsity' | 'ssc' | 'hsc'

const FILTERS: { key: FilterKey; label: string; group?: string; description: string }[] = [
  { key: 'all', label: 'All exams', description: 'Everything available' },
  { key: 'bup', label: 'BUP', group: 'Admission', description: 'Bangladesh University of Professionals' },
  { key: 'varsity', label: 'Varsity', group: 'Admission', description: 'Public university admission' },
  { key: 'ssc', label: 'SSC', description: 'Secondary School Certificate' },
  { key: 'hsc', label: 'HSC', description: 'Higher Secondary Certificate' },
]

function matches(exam: ExamSummary, key: FilterKey) {
  if (key === 'all') return true
  if (key === 'bup' || key === 'varsity') return exam.category === 'admission' && exam.section === key
  return exam.category === key
}

export function ExamBrowser({ exams }: { exams: ExamSummary[] }) {
  const [filter, setFilter] = useState<FilterKey>('all')
  const [changed, setChanged] = useState(false)
  const visible = useMemo(() => exams.filter((e) => matches(e, filter)), [exams, filter])
  const active = FILTERS.find((f) => f.key === filter)!

  return (
    <section aria-labelledby="exams-heading" className="flex flex-col gap-6">
      <div role="tablist" aria-label="Exam category" className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {FILTERS.map((f) => {
          const count = exams.filter((e) => matches(e, f.key)).length
          const selected = f.key === filter
          return (
            <button
              key={f.key}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => {
                setChanged(true)
                setFilter(f.key)
              }}
              className={cn(
                'flex flex-col items-start gap-1 rounded-xl border px-4 py-3 text-left transition-[background-color,border-color,transform] duration-200 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                selected ? 'border-gold/60 bg-gold/10' : 'border-border bg-card hover:-translate-y-0.5 hover:border-foreground/20',
              )}
            >
              <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{f.group ?? (f.key === 'all' ? 'Browse' : 'Board')}</span>
              <span className="flex w-full items-baseline justify-between gap-2">
                <span className={cn('text-lg font-bold', selected ? 'text-gold' : 'text-foreground')}>{f.label}</span>
                <span className="text-sm tabular-nums text-muted-foreground">{count}</span>
              </span>
            </button>
          )
        })}
      </div>

      <div className="flex items-baseline justify-between gap-4 border-b border-border pb-3">
        <h2 id="exams-heading" key={filter} className={cn('text-xl font-bold', changed && 'fa-rise')}>
          {active.label}
        </h2>
        <p className="text-sm text-muted-foreground">{active.description}</p>
      </div>

      {visible.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border px-6 py-14 text-center">
          <p className="font-semibold">No exams here yet</p>
          <p className="mt-1 text-sm text-muted-foreground">New {active.label} exams appear as soon as they are published.</p>
        </div>
      ) : (
        <ul key={filter} className="grid gap-4 md:grid-cols-2">
          {visible.map((exam, i) =>
            changed ? (
              <li key={exam.id} className="fa-rise" style={{ '--delay': `${Math.min(i, 8) * 45}ms` } as CSSProperties}>
                <ExamCard exam={exam} />
              </li>
            ) : (
              <Reveal as="li" key={exam.id} delay={(i % 2) * 90}>
                <ExamCard exam={exam} />
              </Reveal>
            ),
          )}
        </ul>
      )}
    </section>
  )
}

function ExamCard({ exam }: { exam: ExamSummary }) {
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
