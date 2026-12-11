import 'server-only'
import type { SectionId } from '@/lib/auth/sections'
import { getPublishedExams } from './data'
import { getPublishedPapers, type PaperMeta } from './papers'
import { GROUPS, isLevel, subjectFor, type ExamMode, type Level, type Subject, type SubjectGroup, SUBJECTS } from './subjects'
import type { ExamSummary } from './types'

export type PublicPaper = Omit<PaperMeta, 'file' | 'sha256'>

export interface SubjectEntry {
  subject: Subject
  count: number
  chapters: number
}

export interface GroupEntry {
  id: SubjectGroup
  label: string
  labelBn: string
  subjects: SubjectEntry[]
  count: number
}

export interface AcademicCatalog {
  level: Level
  mcq: ExamSummary[]
  written: PublicPaper[]
}

/** Everything the signed-in SSC/HSC account may browse. Section-scoped at the data layer. */
export async function getAcademicCatalog(section: SectionId): Promise<AcademicCatalog | null> {
  if (!isLevel(section)) return null
  const [mcq, written] = await Promise.all([getPublishedExams(section), getPublishedPapers(section)])
  return { level: section, mcq, written }
}

const itemsOf = (c: AcademicCatalog, mode: ExamMode): { subject: string | null; chapter: string | null }[] => (mode === 'mcq' ? c.mcq : c.written)

/** Every catalog subject (plus any extra subjects found in the data), grouped, with real counts. */
export function groupSubjects(c: AcademicCatalog, mode: ExamMode): GroupEntry[] {
  const counts = new Map<string, { subject: Subject; count: number; chapters: Set<string> }>()
  for (const s of SUBJECTS[c.level]) counts.set(s.key, { subject: s, count: 0, chapters: new Set() })
  for (const item of itemsOf(c, mode)) {
    const s = subjectFor(c.level, item.subject)
    const e = counts.get(s.key) ?? counts.set(s.key, { subject: s, count: 0, chapters: new Set() }).get(s.key)!
    e.count++
    if (item.chapter) e.chapters.add(item.chapter)
  }
  return GROUPS.map((g) => {
    const subjects = [...counts.values()].filter((e) => e.subject.group === g.id).map((e) => ({ subject: e.subject, count: e.count, chapters: e.chapters.size }))
    return { ...g, subjects, count: subjects.reduce((n, s) => n + s.count, 0) }
  }).filter((g) => g.subjects.length > 0)
}

export function modeCount(c: AcademicCatalog, mode: ExamMode) {
  return itemsOf(c, mode).length
}

/** Resolve a subject URL key (catalog or "other-…") for this level. */
export function subjectByKey(c: AcademicCatalog, key: string, mode: ExamMode): Subject | null {
  const known = SUBJECTS[c.level].find((s) => s.key === key)
  if (known) return known
  for (const item of itemsOf(c, mode)) {
    const s = subjectFor(c.level, item.subject)
    if (s.key === key) return s
  }
  return null
}

export function examsForSubject(c: AcademicCatalog, key: string): ExamSummary[] {
  return c.mcq.filter((e) => subjectFor(c.level, e.subject).key === key)
}

export function papersForSubject(c: AcademicCatalog, key: string): PublicPaper[] {
  return c.written.filter((p) => subjectFor(c.level, p.subject).key === key).sort((a, b) => a.title.localeCompare(b.title, 'bn'))
}
