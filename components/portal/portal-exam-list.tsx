'use client'

import { useMemo, useState, type CSSProperties } from 'react'
import { ExamCard } from '@/components/exam/exam-card'
import { EXAM_TYPE_LABELS, type ExamSummary } from '@/lib/exams/types'
import { cn } from '@/lib/utils'

type TypeKey = 'all' | ExamSummary['examType']
const TYPE_ORDER: ExamSummary['examType'][] = ['chapter', 'subject', 'full', 'model']

/** The section's exams (already scoped on the server), with type + subject filters. */
export function PortalExamList({ exams, sectionLabel }: { exams: ExamSummary[]; sectionLabel: string }) {
  const [type, setType] = useState<TypeKey>('all')
  const [subject, setSubject] = useState<string>('all')

  const types = TYPE_ORDER.filter((t) => exams.some((e) => e.examType === t))
  const subjects = useMemo(() => {
    const set = new Set<string>()
    exams.forEach((e) => {
      if (e.examType !== 'model' && e.subject) set.add(e.subject)
    })
    return [...set].sort()
  }, [exams])

  const visible = exams.filter((e) => (type === 'all' || e.examType === type) && (subject === 'all' || e.subject === subject))
  const filterKey = `${type}|${subject}`

  if (exams.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border px-6 py-16 text-center">
        <p className="font-semibold">No {sectionLabel} exams are published yet</p>
        <p className="mt-1 text-sm text-muted-foreground">New exams appear here as soon as they are published.</p>
      </div>
    )
  }

  return (
    <section aria-labelledby="exam-list-heading" className="flex flex-col gap-6">
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border pb-3">
          <h2 id="exam-list-heading" className="text-xl font-bold">
            {sectionLabel} examinations
          </h2>
          <p className="text-sm tabular-nums text-muted-foreground" aria-live="polite">
            Showing {visible.length} of {exams.length}
          </p>
        </div>

        {types.length > 1 && (
          <div role="group" aria-label="Exam type" className="flex flex-wrap gap-2">
            <Chip active={type === 'all'} onClick={() => setType('all')} count={exams.length}>
              All
            </Chip>
            {types.map((t) => (
              <Chip key={t} active={type === t} onClick={() => setType(t)} count={exams.filter((e) => e.examType === t).length}>
                {EXAM_TYPE_LABELS[t]}
              </Chip>
            ))}
          </div>
        )}
        {subjects.length > 1 && type !== 'model' && (
          <div role="group" aria-label="Subject" className="flex flex-wrap gap-2">
            <Chip subtle active={subject === 'all'} onClick={() => setSubject('all')}>
              All subjects
            </Chip>
            {subjects.map((s) => (
              <Chip subtle key={s} active={subject === s} onClick={() => setSubject(s)}>
                {s}
              </Chip>
            ))}
          </div>
        )}
      </div>

      {visible.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border px-6 py-12 text-center text-sm text-muted-foreground">No exams match these filters.</p>
      ) : (
        <ul key={filterKey} className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {visible.map((exam, i) => (
            <li key={exam.id} className="fa-rise" style={{ '--delay': `${Math.min(i, 9) * 40}ms` } as CSSProperties}>
              <ExamCard exam={exam} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function Chip({
  active,
  subtle,
  count,
  onClick,
  children,
}: {
  active: boolean
  subtle?: boolean
  count?: number
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'inline-flex h-9 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-[background-color,border-color,color,transform] duration-200 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
        active
          ? subtle
            ? 'border-foreground/30 bg-foreground/10 text-foreground'
            : 'border-primary bg-primary text-primary-foreground'
          : 'border-border bg-card text-muted-foreground hover:border-foreground/25 hover:text-foreground',
      )}
    >
      {children}
      {count !== undefined && <span className={cn('tabular-nums', active ? 'opacity-80' : 'opacity-60')}>{count}</span>}
    </button>
  )
}
