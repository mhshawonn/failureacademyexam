import type { Metadata } from 'next'
import { AcademicHeading, AcademicShell } from '@/components/academic/academic-shell'
import { SubjectBrowser, type BrowserGroup } from '@/components/academic/subject-browser'
import { SECTIONS, isSectionId } from '@/lib/auth/sections'
import { loadAcademic } from '@/lib/exams/academic-route'
import { groupSubjects, modeCount } from '@/lib/exams/catalog'
import { isMode, MODES } from '@/lib/exams/subjects'

export const dynamic = 'force-dynamic'

type Params = Promise<{ section: string; mode: string }>

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { section, mode } = await params
  const label = isSectionId(section) ? SECTIONS[section].label : 'Portal'
  return { title: `${label} ${isMode(mode) ? MODES[mode].label : 'Portal'} | Exam Arena`, robots: { index: false } }
}

export default async function ModePage({ params }: { params: Params }) {
  const { section, mode: requested } = await params
  const { catalog, mode } = await loadAcademic(section, requested, `/portal/${section}/${requested}`)
  const meta = SECTIONS[catalog.level]
  const m = MODES[mode]
  const total = modeCount(catalog, mode)

  const groups: BrowserGroup[] = groupSubjects(catalog, mode).map((g) => ({
    id: g.id,
    label: g.label,
    labelBn: g.labelBn,
    count: g.count,
    subjects: g.subjects.map((s) => ({ key: s.subject.key, name: s.subject.name, nameEn: s.subject.nameEn, paper: s.subject.paper, count: s.count, chapters: s.chapters })),
  }))

  return (
    <AcademicShell section={meta} crumbs={[{ label: meta.label, href: `/portal/${meta.id}` }, { label: m.label }]}>
      <AcademicHeading eyebrow={`${meta.label} · ${m.labelBn}`} title={m.label}>
        <p className="fa-rise text-sm tabular-nums text-muted-foreground" style={{ '--delay': '160ms' } as React.CSSProperties}>
          {total > 0 ? (
            <>
              <span className="font-bold text-foreground">{total}</span> {total === 1 ? m.noun : m.nounPlural} published
            </>
          ) : (
            m.empty
          )}
        </p>
      </AcademicHeading>
      <div className="mx-auto max-w-6xl px-4 py-10 md:px-6 md:py-14">
        <SubjectBrowser level={catalog.level} mode={mode} groups={groups} />
      </div>
    </AcademicShell>
  )
}
