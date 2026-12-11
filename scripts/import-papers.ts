import { createHash } from 'node:crypto'
import { existsSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import type { SupabaseClient } from '@supabase/supabase-js'
import { PAPERS_BUCKET, manifestPath, type PaperManifest, type PaperMeta } from '../lib/exams/paper-manifest'
import { findSubject, type Level } from '../lib/exams/subjects'
import { BANK_DIR, ROOT, flag, getServiceClient, readJson, rel, walkJson } from './lib/bank'

/**
 * Written examinations: question papers (PDF) for viewing only.
 *
 * Usage:
 *   npm run import:papers                     import every paper under question-bank/papers/{ssc,hsc}/
 *   npm run import:papers -- --dry-run        check everything, write nothing
 *   npm run import:papers -- path/to/x.json   only these files
 *
 * Each JSON file (one object or an array) describes papers whose PDF sits next to it:
 *   {
 *     "slug": "ssc-physics-model-test-1",      unique per level, lower-case-with-dashes
 *     "title": "পদার্থবিজ্ঞান মডেল টেস্ট ১",
 *     "subject": "physics",                    catalog key, Bengali or English name
 *     "file": "ssc-physics-model-test-1.pdf",  relative to this JSON file
 *     "chapter": null, "description": null, "total_marks": 50, "duration_minutes": 150,
 *     "instructions": ["..."], "published": true
 *   }
 *
 * Idempotent: papers are matched by slug; PDFs are content-addressed, so an
 * unchanged file is never re-uploaded and an unchanged paper is not rewritten.
 * Papers missing from the files are left as they are (set "published": false to hide one).
 * Nothing is ever deleted.
 */

const DRY_RUN = flag('dry-run')
const PAPERS_DIR = path.join(BANK_DIR, 'papers')
const LEVELS: Level[] = ['ssc', 'hsc']
const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/
const MAX_BYTES = 25 * 1024 * 1024

const explicit = process.argv
  .slice(2)
  .filter((a) => !a.startsWith('--'))
  .flatMap((a) => {
    const p = path.resolve(ROOT, a)
    return p.endsWith('.json') ? [p] : walkJson(p, new Set())
  })
const files = explicit.length ? explicit : walkJson(PAPERS_DIR, new Set())

interface Candidate {
  file: string
  pdf: Buffer
  meta: Omit<PaperMeta, 'updatedAt'>
  warnings: string[]
}

type Result = { file: string; slug?: string; status: 'created' | 'updated' | 'unchanged' | 'failed'; messages: string[] }

const str = (v: unknown, name: string, errors: string[], { required = false, max = 300 } = {}): string | null => {
  if (v === undefined || v === null || v === '') {
    if (required) errors.push(`"${name}" is required`)
    return null
  }
  if (typeof v !== 'string') return errors.push(`"${name}" must be text`), null
  const t = v.trim()
  if (t.length > max) errors.push(`"${name}" is longer than ${max} characters`)
  return t || null
}

const posInt = (v: unknown, name: string, errors: string[], max: number): number | null => {
  if (v === undefined || v === null) return null
  if (typeof v !== 'number' || !Number.isFinite(v) || v <= 0 || v > max) return errors.push(`"${name}" must be a positive number up to ${max}`), null
  return Math.round(v * 100) / 100
}

async function countPages(pdf: Buffer): Promise<number> {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')
  const doc = await pdfjs.getDocument({ data: new Uint8Array(pdf), verbosity: 0 }).promise
  const n = doc.numPages
  await doc.destroy()
  return n
}

async function validate(file: string, raw: unknown): Promise<{ candidate?: Candidate; errors: string[] }> {
  const errors: string[] = []
  const warnings: string[] = []
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { errors: ['Each paper must be a JSON object'] }
  const r = raw as Record<string, unknown>

  const folder = path.relative(PAPERS_DIR, file).split(path.sep)[0]
  const level = (r.level ?? folder) as Level
  if (!LEVELS.includes(level)) errors.push(`"level" must be ssc or hsc (or put the file inside question-bank/papers/ssc or /hsc)`)
  else if (LEVELS.includes(folder as Level) && level !== folder) errors.push(`"level" is "${level}" but the file is inside the "${folder}" folder`)

  const slug = str(r.slug, 'slug', errors, { required: true, max: 120 })
  if (slug && !SLUG_RE.test(slug)) errors.push('"slug" may only contain lower-case letters, digits and single dashes')
  const title = str(r.title, 'title', errors, { required: true, max: 200 })
  const description = str(r.description, 'description', errors, { max: 1000 })
  const subject = str(r.subject, 'subject', errors, { required: true, max: 120 })
  const chapter = str(r.chapter, 'chapter', errors, { max: 200 })
  const totalMarks = posInt(r.total_marks ?? r.totalMarks, 'total_marks', errors, 1000)
  const durationMinutes = posInt(r.duration_minutes ?? r.durationMinutes, 'duration_minutes', errors, 600)
  const published = r.published === undefined ? true : r.published
  if (typeof published !== 'boolean') errors.push('"published" must be true or false')

  let instructions: string[] = []
  if (r.instructions !== undefined && r.instructions !== null) {
    if (!Array.isArray(r.instructions) || r.instructions.some((x) => typeof x !== 'string')) errors.push('"instructions" must be a list of text lines')
    else instructions = (r.instructions as string[]).map((x) => x.trim()).filter(Boolean).slice(0, 30)
  }

  if (subject && LEVELS.includes(level) && !findSubject(level, subject)) {
    warnings.push(`Subject "${subject}" is not in the ${level.toUpperCase()} catalog: it will be listed under "Other subjects"`)
  }

  const pdfName = str(r.file ?? r.pdf, 'file', errors, { required: true, max: 300 })
  let pdf: Buffer | null = null
  if (pdfName) {
    const pdfPath = path.resolve(path.dirname(file), pdfName)
    if (!pdfPath.startsWith(BANK_DIR + path.sep)) errors.push('"file" must point inside question-bank/')
    else if (!existsSync(pdfPath)) errors.push(`PDF not found: ${rel(pdfPath)}`)
    else if (statSync(pdfPath).size > MAX_BYTES) errors.push(`PDF is larger than ${MAX_BYTES / 1024 / 1024} MB`)
    else {
      pdf = readFileSync(pdfPath)
      if (pdf.subarray(0, 5).toString('latin1') !== '%PDF-') errors.push(`${rel(pdfPath)} is not a PDF file`)
    }
  }
  if (errors.length || !pdf) return { errors }

  let pages: number
  try {
    pages = await countPages(pdf)
  } catch (e) {
    return { errors: [`The PDF could not be opened: ${(e as Error).message}`] }
  }

  const sha256 = createHash('sha256').update(pdf).digest('hex')
  return {
    errors,
    candidate: {
      file,
      pdf,
      warnings,
      meta: {
        slug: slug!,
        title: title!,
        description,
        level,
        subject: subject!,
        chapter,
        totalMarks,
        durationMinutes,
        instructions,
        file: `${level}/${slug}-${sha256.slice(0, 8)}.pdf`,
        sizeBytes: pdf.length,
        sha256,
        pages,
        published: published as boolean,
      },
    },
  }
}

async function ensureBucket(supabase: SupabaseClient) {
  const { data } = await supabase.storage.getBucket(PAPERS_BUCKET)
  if (data) {
    if (data.public) throw new Error(`Bucket "${PAPERS_BUCKET}" is PUBLIC. Make it private in Supabase before importing papers.`)
    return
  }
  if (DRY_RUN) return console.log(`(dry run) would create the private bucket "${PAPERS_BUCKET}"`)
  const { error } = await supabase.storage.createBucket(PAPERS_BUCKET, { public: false, fileSizeLimit: MAX_BYTES, allowedMimeTypes: ['application/pdf', 'application/json'] })
  if (error) throw new Error(`Could not create bucket "${PAPERS_BUCKET}": ${error.message}`)
  console.log(`Created private bucket "${PAPERS_BUCKET}"`)
}

async function readManifest(supabase: SupabaseClient, level: Level): Promise<PaperManifest> {
  const { data, error } = await supabase.storage.from(PAPERS_BUCKET).download(manifestPath(level))
  if (error || !data) return { version: 1, papers: [] }
  const json = JSON.parse(await data.text()) as PaperManifest
  if (!Array.isArray(json.papers)) throw new Error(`${manifestPath(level)} is malformed; fix or remove it before importing`)
  return json
}

const same = (a: Omit<PaperMeta, 'updatedAt'>, b: PaperMeta) => {
  const { updatedAt: _u, ...rest } = b
  return JSON.stringify(a, Object.keys(a).sort()) === JSON.stringify(rest, Object.keys(a).sort())
}

async function main() {
  console.log(`Question paper import${DRY_RUN ? ' (DRY RUN - nothing will be written)' : ''}`)
  if (files.length === 0) return console.log(`No paper files found in ${rel(PAPERS_DIR)}/{ssc,hsc}/`)

  const results: Result[] = []
  const candidates: Candidate[] = []
  const slugs = new Map<string, string>()

  for (const file of files) {
    const r = rel(file)
    const { data, error } = readJson(file)
    if (error) {
      results.push({ file: r, status: 'failed', messages: [error] })
      continue
    }
    for (const raw of Array.isArray(data) ? data : [data]) {
      const { candidate, errors } = await validate(file, raw)
      if (!candidate) {
        results.push({ file: r, slug: (raw as { slug?: string })?.slug, status: 'failed', messages: errors })
        continue
      }
      const key = `${candidate.meta.level}/${candidate.meta.slug}`
      if (slugs.has(key)) {
        results.push({ file: r, slug: candidate.meta.slug, status: 'failed', messages: [`Slug "${candidate.meta.slug}" is also defined in ${slugs.get(key)}`] })
        continue
      }
      slugs.set(key, r)
      candidates.push(candidate)
    }
  }

  const supabase = getServiceClient()
  await ensureBucket(supabase)

  for (const level of LEVELS) {
    const mine = candidates.filter((c) => c.meta.level === level)
    if (mine.length === 0) continue
    const manifest = DRY_RUN ? await readManifest(supabase, level).catch(() => ({ version: 1 as const, papers: [] })) : await readManifest(supabase, level)
    let changed = false

    for (const c of mine) {
      const r = rel(c.file)
      const existing = manifest.papers.find((p) => p.slug === c.meta.slug)
      if (existing && same(c.meta, existing)) {
        results.push({ file: r, slug: c.meta.slug, status: 'unchanged', messages: c.warnings })
        continue
      }
      if (!DRY_RUN && existing?.sha256 !== c.meta.sha256) {
        const { error } = await supabase.storage.from(PAPERS_BUCKET).upload(c.meta.file, c.pdf, { contentType: 'application/pdf', cacheControl: '3600', upsert: false })
        // Content-addressed: an object already at this path holds these exact bytes.
        if (error && !/already exists|duplicate/i.test(error.message)) {
          results.push({ file: r, slug: c.meta.slug, status: 'failed', messages: [`Upload failed: ${error.message}`] })
          continue
        }
      }
      const next: PaperMeta = { ...c.meta, updatedAt: new Date().toISOString() }
      if (existing) Object.assign(existing, next)
      else manifest.papers.push(next)
      changed = true
      results.push({ file: r, slug: c.meta.slug, status: existing ? 'updated' : 'created', messages: c.warnings })
    }

    if (changed && !DRY_RUN) {
      manifest.papers.sort((a, b) => a.slug.localeCompare(b.slug))
      const body = Buffer.from(JSON.stringify(manifest, null, 2))
      const { error } = await supabase.storage.from(PAPERS_BUCKET).upload(manifestPath(level), body, { contentType: 'application/json', cacheControl: '0', upsert: true })
      if (error) throw new Error(`Could not write ${manifestPath(level)}: ${error.message}`)
    }
  }

  console.log('')
  for (const res of results) {
    const label = res.status === 'failed' ? 'FAILED' : DRY_RUN && res.status !== 'unchanged' ? `OK (${res.status === 'created' ? 'new' : 'update'})` : res.status.toUpperCase()
    console.log(`${label.padEnd(14)} ${res.slug ?? ''}  ${res.file}`)
    res.messages.forEach((m) => console.log(`               - ${m}`))
  }
  const count = (s: Result['status']) => results.filter((x) => x.status === s).length
  console.log(`\n${count('created')} new, ${count('updated')} updated, ${count('unchanged')} unchanged, ${count('failed')} failed`)
  if (!DRY_RUN && (count('created') || count('updated'))) console.log('The portal shows changes within about a minute.')
  if (count('failed')) process.exitCode = 1
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e)
  process.exit(1)
})
