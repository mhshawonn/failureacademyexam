import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { Clock, FileText, Layers, Trophy } from 'lucide-react'
import { AcademicShell, Eyebrow } from '@/components/academic/academic-shell'
import { formatMinutes } from '@/components/academic/paper-card'
import { PdfViewer } from '@/components/academic/pdf-viewer'
import { SECTIONS } from '@/lib/auth/sections'
import { loadAcademic } from '@/lib/exams/academic-route'
import { subjectFor, MODES } from '@/lib/exams/subjects'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { robots: { index: false } }

type Params = Promise<{ section: string; mode: string; subject: string; paper: string }>

export default async function PaperPage({ params }: { params: Params }) {
  const { section, mode: requested, subject: key, paper: slug } = await params
  const { catalog, mode } = await loadAcademic(section, requested, `/portal/${section}/${requested}/${key}/${slug}`)
  // Only written examinations have question papers; MCQ exams open in the exam engine.
  if (mode !== 'written') notFound()
  const paper = catalog.written.find((p) => p.slug === slug)
  if (!paper) notFound()
  const subject = subjectFor(catalog.level, paper.subject)
  if (subject.key !== key) redirect(`/portal/${catalog.level}/written/${subject.key}/${paper.slug}`)

  const meta = SECTIONS[catalog.level]
  const base = `/portal/${meta.id}/written`
  const facts = [
    paper.chapter && { icon: <Layers aria-hidden="true" />, label: 'Chapter', value: paper.chapter },
    paper.totalMarks != null && { icon: <Trophy aria-hidden="true" />, label: 'Total marks', value: String(paper.totalMarks) },
    paper.durationMinutes != null && { icon: <Clock aria-hidden="true" />, label: 'Duration', value: formatMinutes(paper.durationMinutes) },
    paper.pages != null && { icon: <FileText aria-hidden="true" />, label: 'Pages', value: String(paper.pages) },
  ].filter(Boolean) as { icon: React.ReactNode; label: string; value: string }[]

  return (
    <AcademicShell
      section={meta}
      crumbs={[{ label: meta.label, href: `/portal/${meta.id}` }, { label: MODES.written.label, href: base }, { label: subject.name, href: `${base}/${subject.key}` }, { label: paper.title }]}
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-2 py-6 sm:px-4 md:px-6 md:py-10">
        <header className="flex flex-col gap-4 px-2 sm:px-0">
          <Eyebrow>{`${meta.label} · ${MODES.written.label} · ${subject.name}`}</Eyebrow>
          <h1 className="text-2xl font-extrabold leading-tight tracking-[-0.01em] text-balance sm:text-3xl md:text-4xl">{paper.title}</h1>
          {paper.description && <p className="max-w-3xl text-base leading-relaxed text-muted-foreground text-pretty">{paper.description}</p>}
          {facts.length > 0 && (
            <dl className="flex flex-wrap gap-2">
              {facts.map((f) => (
                <div key={f.label} className="inline-flex items-center gap-2 rounded-lg border border-[#292929] bg-[#111111] px-3 py-1.5 text-sm">
                  <span className="text-[#e5354f] [&_svg]:size-4">{f.icon}</span>
                  <dt className="text-muted-foreground">{f.label}</dt>
                  <dd className="font-semibold tabular-nums">{f.value}</dd>
                </div>
              ))}
            </dl>
          )}
          {paper.instructions.length > 0 && (
            <details className="group max-w-3xl rounded-xl border border-[#292929] bg-[#111111] open:pb-1">
              <summary className="cursor-pointer list-none px-4 py-3 text-sm font-semibold marker:hidden [&::-webkit-details-marker]:hidden">
                Instructions <span className="text-muted-foreground group-open:hidden">(show)</span>
              </summary>
              <ol className="list-decimal space-y-1.5 px-4 pb-3 pl-9 text-sm leading-relaxed text-muted-foreground">
                {paper.instructions.map((line, i) => (
                  <li key={i}>{line}</li>
                ))}
              </ol>
            </details>
          )}
        </header>

        <PdfViewer slug={paper.slug} title={paper.title} />
      </div>
    </AcademicShell>
  )
}
