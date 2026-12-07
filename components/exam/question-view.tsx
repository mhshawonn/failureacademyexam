'use client'

import { cn } from '@/lib/utils'
import type { PublicQuestion } from '@/lib/exams/types'
import { formatMarks } from '@/lib/exams/scoring'
import { BilingualText } from './math-text'

export function QuestionAssets({ question }: { question: Pick<PublicQuestion, 'imageUrl' | 'assets'> }) {
  const images = [
    ...(question.imageUrl ? [{ url: question.imageUrl, captionBn: null, captionEn: null, type: 'image' }] : []),
    ...question.assets,
  ]
  if (!images.length) return null
  return (
    <div className="flex flex-col gap-3">
      {images.map((a) => (
        <figure key={a.url} className="flex flex-col gap-2 overflow-hidden rounded-lg border border-border bg-foreground/95 p-2">
          {/* eslint-disable-next-line @next/next/no-img-element -- question assets come from arbitrary bank URLs */}
          <img src={a.url} alt={a.captionEn || a.captionBn || `Question ${a.type}`} className="mx-auto max-h-80 w-auto object-contain" loading="lazy" />
          {(a.captionBn || a.captionEn) && (
            <figcaption className="text-center text-xs text-background/70">
              {[a.captionBn, a.captionEn].filter(Boolean).join(' · ')}
            </figcaption>
          )}
        </figure>
      ))}
    </div>
  )
}

export function QuestionView({
  question,
  index,
  total,
  selected,
  disabled,
  onSelect,
}: {
  question: PublicQuestion
  index: number
  total: number
  selected: string | undefined
  disabled: boolean
  onSelect: (optionId: string) => void
}) {
  const groupLabel = `question-${question.id}-label`
  return (
    <article className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="font-semibold text-gold">
          Question {index + 1} <span className="text-muted-foreground">of {total}</span>
        </span>
        <span className="flex items-center gap-2 text-muted-foreground">
          <span className="rounded-md bg-secondary px-2 py-0.5 text-xs text-secondary-foreground">{question.subject}</span>
          {formatMarks(question.marks)} mark{question.marks === 1 ? '' : 's'}
        </span>
      </header>

      <div id={groupLabel} className="text-lg font-semibold leading-relaxed md:text-xl">
        <BilingualText bn={question.questionBn} en={question.questionEn} secondaryClassName="text-base font-normal md:text-lg" />
      </div>

      <QuestionAssets question={question} />

      <div role="radiogroup" aria-labelledby={groupLabel} className="flex flex-col gap-3">
        {question.options.map((opt, i) => {
          const checked = selected === opt.id
          return (
            <button
              key={opt.id}
              type="button"
              role="radio"
              aria-checked={checked}
              disabled={disabled}
              onClick={() => onSelect(opt.id)}
              className={cn(
                'flex items-start gap-4 rounded-xl border px-4 py-3.5 text-left leading-relaxed transition-[background-color,border-color,transform] duration-150 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed',
                checked ? 'border-gold bg-gold/10' : 'border-border bg-card hover:border-foreground/25 hover:bg-accent',
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  'flex size-8 shrink-0 items-center justify-center rounded-full border text-sm font-bold uppercase transition-colors duration-150',
                  checked ? 'fa-pop border-gold bg-gold text-background' : 'border-border text-muted-foreground',
                )}
              >
                {String.fromCharCode(65 + i)}
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-2 pt-0.5">
                <BilingualText bn={opt.bn} en={opt.en} secondaryClassName="text-sm" />
                {opt.image_url && (
                  // eslint-disable-next-line @next/next/no-img-element -- option assets come from arbitrary bank URLs
                  <img src={opt.image_url} alt={`Option ${String.fromCharCode(65 + i)}`} className="max-h-40 w-auto rounded-md bg-foreground/95 object-contain p-1" />
                )}
              </span>
            </button>
          )
        })}
      </div>
    </article>
  )
}
