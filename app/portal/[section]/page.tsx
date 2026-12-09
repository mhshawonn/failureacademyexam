import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { PortalBar, PortalMasthead } from '@/components/portal/portal-header'
import { PortalExamList } from '@/components/portal/portal-exam-list'
import { SiteFooter } from '@/components/site-footer'
import { requireSession } from '@/lib/auth/session'
import { isSectionId, portalPath, SECTIONS } from '@/lib/auth/sections'
import { getPublishedExams } from '@/lib/exams/data'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ section: string }> }): Promise<Metadata> {
  const { section } = await params
  const label = isSectionId(section) ? SECTIONS[section].label : 'Portal'
  return { title: `${label} Portal | Exam Arena`, robots: { index: false } }
}

export default async function SectionPortal({ params }: { params: Promise<{ section: string }> }) {
  const { section: requested } = await params
  if (!isSectionId(requested)) notFound()
  const session = await requireSession(portalPath(requested))
  // The URL never grants access: an account is always sent to its own section.
  if (session.section !== requested) redirect(portalPath(session.section))

  const meta = SECTIONS[session.section]
  const exams = await getPublishedExams(session.section)

  return (
    <div className="min-h-dvh">
      <PortalBar section={meta} />
      <main>
        <PortalMasthead section={meta} examCount={exams.length} />
        <div className="mx-auto max-w-6xl px-4 py-12 md:px-6 md:py-16">
          <PortalExamList exams={exams} sectionLabel={meta.label} />
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
