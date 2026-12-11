import Link from 'next/link'
import { ArrowRight, Clock, FileText, Layers, Trophy } from 'lucide-react'

export interface PaperCardData {
  slug: string
  title: string
  description: string | null
  chapter: string | null
  totalMarks: number | null
  durationMinutes: number | null
  pages: number | null
}

export const formatMinutes = (m: number) => (m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`)

/** A written question paper. Opens the in-page viewer: there is nothing to submit. */
export function PaperCard({ href, paper }: { href: string; paper: PaperCardData }) {
  return (
    <Link
      href={href}
      className="group flex h-full flex-col gap-5 rounded-xl border border-[#292929] bg-[#111111] p-5 transition-[transform,border-color,background-color] duration-200 hover:-translate-y-0.5 hover:border-[#C60024]/60 hover:bg-[#171717] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-lg border border-[#C60024]/35 bg-[#C60024]/10 text-[#e5354f] [&_svg]:size-5">
          <FileText aria-hidden="true" />
        </span>
        <div className="flex min-w-0 flex-col gap-1">
          <h3 className="text-base font-bold leading-snug text-balance">{paper.title}</h3>
          {paper.description && <p className="line-clamp-2 text-sm text-muted-foreground">{paper.description}</p>}
        </div>
      </div>
      <dl className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
        {paper.chapter && <Meta icon={<Layers aria-hidden="true" />} label="Chapter" value={paper.chapter} />}
        {paper.totalMarks != null && <Meta icon={<Trophy aria-hidden="true" />} label="Total marks" value={String(paper.totalMarks)} />}
        {paper.durationMinutes != null && <Meta icon={<Clock aria-hidden="true" />} label="Duration" value={formatMinutes(paper.durationMinutes)} />}
        {paper.pages != null && <Meta icon={<FileText aria-hidden="true" />} label="Pages" value={String(paper.pages)} />}
      </dl>
      <span className="mt-auto inline-flex items-center gap-2 text-sm font-semibold text-foreground">
        View question paper
        <ArrowRight className="size-4 text-[#e5354f] transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
      </span>
    </Link>
  )
}

function Meta({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="inline-flex items-center gap-1.5">
      <span className="text-[#e5354f] [&_svg]:size-3.5">{icon}</span>
      <dt className="sr-only">{label}</dt>
      <dd>
        <span className="text-foreground">{value}</span>
        {label === 'Total marks' && ' marks'}
        {label === 'Pages' && ` page${value === '1' ? '' : 's'}`}
      </dd>
    </div>
  )
}
