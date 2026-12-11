/**
 * The four shared section accounts. Safe to import anywhere: holds no secrets.
 * The authoritative section of a signed-in user comes from Supabase
 * app_metadata (see lib/auth/session.ts), never from the URL or the browser.
 */
export const SECTION_IDS = ['bup', 'varsity', 'ssc', 'hsc'] as const
export type SectionId = (typeof SECTION_IDS)[number]

export interface SectionMeta {
  id: SectionId
  /** Login username (matched case-insensitively). */
  username: string
  label: string
  fullName: string
  /** BUP and Varsity are run jointly with Alma Mater. */
  cobranded: boolean
  blurb: string
}

export const SECTIONS: Record<SectionId, SectionMeta> = {
  bup: {
    id: 'bup',
    username: 'BUP',
    label: 'BUP',
    fullName: 'Bangladesh University of Professionals',
    cobranded: true,
    blurb: 'Chapter tests, full-syllabus papers and standard model tests for BUP admission.',
  },
  varsity: {
    id: 'varsity',
    username: 'Varsity',
    label: 'Varsity',
    fullName: 'Public University Admission',
    cobranded: true,
    blurb: 'Timed admission practice for public university entrance examinations.',
  },
  ssc: {
    id: 'ssc',
    username: 'SSC',
    label: 'SSC',
    fullName: 'Secondary School Certificate',
    cobranded: false,
    blurb: 'Board-style MCQ exams and written question papers for SSC candidates.',
  },
  hsc: {
    id: 'hsc',
    username: 'HSC',
    label: 'HSC',
    fullName: 'Higher Secondary Certificate',
    cobranded: false,
    blurb: 'Board-style MCQ exams and written question papers for HSC candidates.',
  },
}

export function isSectionId(v: unknown): v is SectionId {
  return typeof v === 'string' && (SECTION_IDS as readonly string[]).includes(v)
}

export function sectionForUsername(username: string): SectionId | null {
  const u = username.trim().toLowerCase()
  return SECTION_IDS.find((id) => SECTIONS[id].username.toLowerCase() === u) ?? null
}

export const portalPath = (section: SectionId) => `/portal/${section}`
