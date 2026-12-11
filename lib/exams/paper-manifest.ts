import type { Level } from './subjects'

/**
 * Written examinations are question papers (PDF) for viewing only.
 *
 * Storage: a PRIVATE Supabase Storage bucket. Each level has one manifest,
 * `<level>/index.json`, written only by `npm run import:papers`. Nothing in the
 * bucket is readable by anon or by a signed-in section account directly; the
 * server checks the session's section, then hands out a short-lived signed URL
 * for that one file.
 */
export const PAPERS_BUCKET = 'question-papers'
export const SIGNED_URL_SECONDS = 120

export interface PaperMeta {
  slug: string
  title: string
  description: string | null
  level: Level
  /** Subject as written in the import file (catalog key or name). */
  subject: string
  chapter: string | null
  totalMarks: number | null
  durationMinutes: number | null
  instructions: string[]
  /** Object path inside the bucket. Content-addressed: `<level>/<slug>-<sha8>.pdf`. */
  file: string
  sizeBytes: number
  sha256: string
  pages: number | null
  published: boolean
  updatedAt: string
}

export interface PaperManifest {
  version: 1
  papers: PaperMeta[]
}

export const manifestPath = (level: Level) => `${level}/index.json`
