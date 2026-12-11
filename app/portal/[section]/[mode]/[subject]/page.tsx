import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { AcademicHeading, AcademicShell, EmptyState } from '@/components/academic/academic-shell'
import { PaperCard } from '@/components/academic/paper-card'
import { ExamCard } from '@/components/exam/exam-card'
import { SECTIONS } from '@/lib/auth/sections'
import { loadAcademic } from '@/lib/exams/academic-route'
import { examsForSubject, papersForSubject, subjectByKey } from '@/lib/exams/catalog'
import { GROUPS, MODES } from '@/lib/exams/subjects'
import type { ExamSummary } from '@/lib/exams/types'

export const dynamic = 'force-dynamic'

type Params = Promise<{ section: string; mode: string; subject: string }>

export const metadata: Metadata = { robots: { index: false } }

const NO_CHAPTER = '\u0000'

/** Chapter tests first (in import order), then whole-subject tests. */
function byChapter(exams: ExamSummary[]) {
  const map = new Map<string, ExamSummary[]>()
  for (const e of exams) {
    const k = e.chapter?.trim() || NO_CHAPTER
    map.set(k, [...(map.get(k) ?? []), e])
  }
  return [...map.entries()].sort(([a], [b]) => Number(a === NO_CHAPTER) - Number(b === NO_CHAPTER))
}

export default async function SubjectPage({ params }: { params: Params }) {
  const { section, mode: requested, subject: key } = await params
  const { catalog, mode } = await loadAcademic(section, requested, `/portal/${section}/${requested}/${key}`)
  const subject = subjectByKey(catalog, key, mode)
  if (!subject) notFound()

  const meta = SECTIONS[catalog.level]
  const m = MODES[mode]
  const base = `/portal/${meta.id}/${mode}`
  const group = GROUPS.find((g) => g.id === subject.group)!
  const exams = mode === 'mcq' ? examsForSubject(catalog, subject.key) : []
  const papers = mode === 'written' ? papersForSubject(catalog, subject.key) : []
  const count = mode === 'mcq' ? exams.length : papers.length

  return (
    <AcademicShell section={meta} crumbs={[{ label: meta.label, href: `/portal/${meta.id}` }, { label: m.label, href: base }, { label: subject.name }]}>
      <AcademicHeading eyebrow={`${meta.label} · ${m.label} · ${group.label}`} title={subject.name} subtitle={subject.nameEn !== subject.name ? subject.nameEn : undefined}>
        <p className="fa-rise text-sm tabular-nums text-muted-foreground" style={{ '--delay': '180ms' } as React.CSSProperties}>
          {count > 0 ? (
            <>
              <span className="font-bold text-foreground">{count}</span> {count === 1 ? m.noun : m.nounPlural}
            </>
          ) : (
            m.empty
          )}
        </p>
      </AcademicHeading>

      <div className="mx-auto flex max-w-6xl flex-col gap-12 px-4 py-10 md:px-6 md:py-14">
        {count === 0 && <EmptyState title={m.empty} body="New papers appear here as soon as they are published." />}

        {mode === 'mcq' &&
          byChapter(exams).map(([chapter, list]) => (
            <section key={chapter} className="flex flex-col gap-4">
              <h2 className="border-b border-[#292929] pb-3 text-lg font-bold">{chapter === NO_CHAPTER ? 'Full subject' : chapter}</h2>
              <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {list.map((e) => (
                  <li key={e.id}>
                    <ExamCard exam={e} />
                  </li>
                ))}
              </ul>
            </section>
          ))}

        {papers.length > 0 && (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {papers.map((p) => (
              <li key={p.slug}>
                <PaperCard href={`${base}/${subject.key}/${p.slug}`} paper={p} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </AcademicShell>
  )
}
