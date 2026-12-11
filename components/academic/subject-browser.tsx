'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowRight, BookOpen, Layers } from 'lucide-react'
import { MODES, type ExamMode, type Level, type SubjectGroup } from '@/lib/exams/subjects'
import { cn } from '@/lib/utils'

/** Serialisable shape passed from the server page. */
export interface BrowserGroup {
  id: SubjectGroup
  label: string
  labelBn: string
  count: number
  subjects: { key: string; name: string; nameEn: string; paper: 1 | 2 | null; count: number; chapters: number }[]
}

/**
 * Group → subject picker. Groups are filters, not a choice the student must
 * make: "All groups" is the default, so a student can open any subject.
 */
export function SubjectBrowser({ level, mode, groups }: { level: Level; mode: ExamMode; groups: BrowserGroup[] }) {
  const [group, setGroup] = useState<SubjectGroup | 'all'>('all')
  const [availableOnly, setAvailableOnly] = useState(false)
  const m = MODES[mode]

  const shown = groups
    .filter((g) => group === 'all' || g.id === group)
    .map((g) => ({ ...g, subjects: availableOnly ? g.subjects.filter((s) => s.count > 0) : g.subjects }))
    .filter((g) => g.subjects.length > 0)

  const chip = (active: boolean) =>
    cn(
      'inline-flex h-9 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
      active ? 'border-[#C60024] bg-[#C60024] text-white' : 'border-[#292929] bg-[#111111] text-muted-foreground hover:border-[#C60024]/50 hover:text-foreground',
    )

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div role="group" aria-label="Filter by group" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
          <button type="button" aria-pressed={group === 'all'} onClick={() => setGroup('all')} className={chip(group === 'all')}>
            All groups
          </button>
          {groups.map((g) => (
            <button key={g.id} type="button" aria-pressed={group === g.id} onClick={() => setGroup(g.id)} className={chip(group === g.id)}>
              {g.label}
              <span className={cn('tabular-nums', group === g.id ? 'text-white/80' : 'text-[#777]')}>{g.count}</span>
            </button>
          ))}
        </div>
        <label className="inline-flex cursor-pointer items-center gap-2 self-start text-sm text-muted-foreground sm:self-auto">
          <input type="checkbox" checked={availableOnly} onChange={(e) => setAvailableOnly(e.target.checked)} className="size-4 accent-[#C60024]" />
          Only subjects with {m.nounPlural}
        </label>
      </div>

      {shown.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-[#292929] bg-[#111111] px-6 py-14 text-center text-muted-foreground">{m.empty}</p>
      ) : (
        shown.map((g) => (
          <section key={g.id} aria-labelledby={`group-${g.id}`} className="flex flex-col gap-4">
            <div className="flex items-baseline gap-3 border-b border-[#292929] pb-3">
              <h2 id={`group-${g.id}`} className="text-xl font-bold">
                {g.label}
              </h2>
              <span className="text-sm text-muted-foreground">{g.labelBn}</span>
            </div>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {g.subjects.map((s) => (
                <li key={s.key}>
                  <SubjectCard level={level} mode={mode} subject={s} />
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  )
}

function SubjectCard({ level, mode, subject: s }: { level: Level; mode: ExamMode; subject: BrowserGroup['subjects'][number] }) {
  const m = MODES[mode]
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h3 className="text-base font-bold leading-snug">{s.name}</h3>
          {s.nameEn !== s.name && <p className="truncate text-xs text-muted-foreground">{s.nameEn}</p>}
        </div>
        {s.paper && <span className="shrink-0 rounded-md border border-[#C60024]/40 bg-[#C60024]/10 px-2 py-0.5 text-xs font-semibold text-[#e5354f]">{s.paper === 1 ? '1st Paper' : '2nd Paper'}</span>}
      </div>
      {s.count > 0 ? (
        <div className="mt-auto flex items-center justify-between gap-3 text-sm">
          <span className="flex flex-wrap items-center gap-x-4 gap-y-1 text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <BookOpen className="size-3.5 text-[#e5354f]" aria-hidden="true" />
              <span className="font-semibold tabular-nums text-foreground">{s.count}</span> {s.count === 1 ? m.noun : m.nounPlural}
            </span>
            {s.chapters > 0 && (
              <span className="inline-flex items-center gap-1.5">
                <Layers className="size-3.5 text-[#e5354f]" aria-hidden="true" />
                <span className="tabular-nums">{s.chapters}</span> chapter{s.chapters === 1 ? '' : 's'}
              </span>
            )}
          </span>
          <ArrowRight className="size-4 shrink-0 text-[#e5354f] transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
        </div>
      ) : (
        <p className="mt-auto text-sm text-[#777]">{m.empty}</p>
      )}
    </>
  )
  const base = 'flex h-full flex-col gap-3 rounded-xl border p-4 sm:min-h-32 sm:gap-4'
  if (s.count === 0) {
    return (
      <div className={cn(base, 'border-[#1f1f1f] bg-[#0d0d0d]')} aria-disabled="true">
        {body}
      </div>
    )
  }
  return (
    <Link
      href={`/portal/${level}/${mode}/${s.key}`}
      className={cn(
        base,
        'group border-[#292929] bg-[#111111] transition-[transform,border-color,background-color] duration-200 hover:-translate-y-0.5 hover:border-[#C60024]/60 hover:bg-[#171717] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
      )}
    >
      {body}
    </Link>
  )
}
