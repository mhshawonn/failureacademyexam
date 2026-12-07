'use client'

import { cn } from '@/lib/utils'
import type { AnswerMap, PublicQuestion } from '@/lib/exams/types'

export type PaletteStatus = 'not-visited' | 'not-answered' | 'answered' | 'review' | 'answered-review'

export function getStatus(id: string, answers: AnswerMap, marked: Set<string>, visited: Set<string>): PaletteStatus {
  const answered = id in answers
  if (marked.has(id)) return answered ? 'answered-review' : 'review'
  if (answered) return 'answered'
  return visited.has(id) ? 'not-answered' : 'not-visited'
}

const STATUS_STYLE: Record<PaletteStatus, string> = {
  'not-visited': 'border-border bg-background text-muted-foreground',
  'not-answered': 'border-primary/70 bg-primary/10 text-foreground',
  answered: 'border-success bg-success text-background',
  review: 'border-review bg-review text-foreground',
  'answered-review': 'border-review bg-review text-foreground',
}

const STATUS_LABEL: Record<PaletteStatus, string> = {
  'not-visited': 'Not visited',
  'not-answered': 'Not answered',
  answered: 'Answered',
  review: 'Marked for review',
  'answered-review': 'Answered and marked for review',
}

export function QuestionPalette({
  questions,
  answers,
  marked,
  visited,
  current,
  onSelect,
}: {
  questions: PublicQuestion[]
  answers: AnswerMap
  marked: Set<string>
  visited: Set<string>
  current: number
  onSelect: (index: number) => void
}) {
  const counts = questions.reduce(
    (acc, q) => {
      acc[getStatus(q.id, answers, marked, visited)]++
      return acc
    },
    { 'not-visited': 0, 'not-answered': 0, answered: 0, review: 0, 'answered-review': 0 } as Record<PaletteStatus, number>,
  )

  return (
    <div className="flex flex-col gap-5">
      <nav aria-label="Question palette">
        <ol className="grid grid-cols-6 gap-2 sm:grid-cols-8 lg:grid-cols-5">
          {questions.map((q, i) => {
            const status = getStatus(q.id, answers, marked, visited)
            return (
              <li key={q.id}>
                <button
                  type="button"
                  onClick={() => onSelect(i)}
                  aria-current={i === current ? 'step' : undefined}
                  aria-label={`Question ${i + 1}, ${STATUS_LABEL[status]}`}
                  className={cn(
                    'relative flex aspect-square w-full items-center justify-center rounded-lg border text-sm font-semibold tabular-nums transition-[transform,background-color,border-color,color] duration-200 hover:scale-105 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                    STATUS_STYLE[status],
                    i === current && 'ring-2 ring-gold ring-offset-2 ring-offset-card',
                  )}
                >
                  {i + 1}
                  {status === 'answered-review' && (
                    <span aria-hidden="true" className="absolute -right-1 -top-1 size-3 rounded-full border-2 border-card bg-success" />
                  )}
                </button>
              </li>
            )
          })}
        </ol>
      </nav>

      <ul className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2 lg:grid-cols-1">
        {(Object.keys(STATUS_LABEL) as PaletteStatus[]).map((s) => (
          <li key={s} className="flex items-center gap-2">
            <span aria-hidden="true" className={cn('relative size-4 shrink-0 rounded border', STATUS_STYLE[s])}>
              {s === 'answered-review' && <span className="absolute -right-1 -top-1 size-2 rounded-full bg-success" />}
            </span>
            <span className="text-muted-foreground">{STATUS_LABEL[s]}</span>
            <span className="ml-auto font-semibold tabular-nums">{counts[s]}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
