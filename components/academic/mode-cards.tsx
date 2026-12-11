import Link from 'next/link'
import { ArrowRight, FileText, ListChecks } from 'lucide-react'
import { MODES, type ExamMode, type Level } from '@/lib/exams/subjects'

const COPY: Record<ExamMode, { icon: React.ReactNode; description: string }> = {
  mcq: {
    icon: <ListChecks aria-hidden="true" />,
    description: 'Timed multiple-choice exams with instant scoring, answer review and a question palette.',
  },
  written: {
    icon: <FileText aria-hidden="true" />,
    description: 'Board-style written question papers to read online, with zoom, page navigation and full screen.',
  },
}

/** The two entry points of the SSC / HSC dashboard. Counts are real published items. */
export function ModeCards({ level, counts }: { level: Level; counts: Record<ExamMode, number> }) {
  return (
    <ul className="grid gap-5 md:grid-cols-2">
      {(Object.keys(MODES) as ExamMode[]).map((mode, i) => {
        const m = MODES[mode]
        const n = counts[mode]
        return (
          <li key={mode} className="fa-rise" style={{ '--delay': `${180 + i * 90}ms` } as React.CSSProperties}>
            <Link
              href={`/portal/${level}/${mode}`}
              className="group relative flex h-full flex-col gap-6 overflow-hidden rounded-2xl border border-[#292929] bg-[#111111] p-6 transition-[transform,border-color,box-shadow] duration-300 ease-[var(--ease-out)] hover:-translate-y-1 hover:border-[#C60024]/60 hover:shadow-[0_24px_60px_-24px_rgb(198_0_36/0.45)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring md:p-8"
            >
              <span aria-hidden="true" className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#C60024]/70 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
              <div className="flex items-start justify-between gap-4">
                <span className="grid size-14 place-items-center rounded-xl border border-[#C60024]/35 bg-[#C60024]/10 text-[#e5354f] transition-colors duration-300 group-hover:bg-[#C60024] group-hover:text-white [&_svg]:size-7">
                  {COPY[mode].icon}
                </span>
                <span className="rounded-full border border-[#292929] bg-[#171717] px-3 py-1 text-sm tabular-nums text-muted-foreground">
                  <span className="font-bold text-foreground">{n}</span> {n === 1 ? m.noun : m.nounPlural}
                </span>
              </div>
              <div className="flex flex-col gap-2">
                <h2 className="text-2xl font-extrabold tracking-[-0.01em] md:text-3xl">{m.label}</h2>
                <p className="text-sm font-medium text-[#e5354f]">{m.labelBn}</p>
                <p className="mt-1 text-base leading-relaxed text-muted-foreground text-pretty">{COPY[mode].description}</p>
              </div>
              <span className="mt-auto inline-flex items-center gap-2 text-sm font-semibold">
                {n === 0 ? <span className="text-muted-foreground">{m.empty} Browse subjects</span> : 'Browse subjects'}
                <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
              </span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
