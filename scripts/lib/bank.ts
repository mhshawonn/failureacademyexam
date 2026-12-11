import { config as loadEnv } from 'dotenv'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import {
  validateQuestion,
  type Category,
  type Issue,
  type NormalizedQuestion,
} from '../../lib/question-bank/schema'

export const ROOT = path.resolve(__dirname, '..', '..')
export const BANK_DIR = path.join(ROOT, 'question-bank')
export const EXAMS_DIR = path.join(BANK_DIR, 'exams')
const SKIP_DIRS = new Set(['exams', 'papers', 'schema', 'examples', 'assets', 'node_modules'])

export const args = new Set(process.argv.slice(2))
export const flag = (name: string) => args.has(`--${name}`)

export function rel(file: string) {
  return path.relative(ROOT, file)
}

export function walkJson(dir: string, skip = SKIP_DIRS): string[] {
  const out: string[] = []
  let entries: string[] = []
  try {
    entries = readdirSync(dir)
  } catch {
    return out
  }
  for (const name of entries.sort()) {
    if (name.startsWith('.') || name.startsWith('_')) continue
    const full = path.join(dir, name)
    if (statSync(full).isDirectory()) {
      if (!skip.has(name)) out.push(...walkJson(full, skip))
    } else if (name.toLowerCase().endsWith('.json')) out.push(full)
  }
  return out
}

/** Folder rules: question-bank/admission/bup, admission/varsity, ssc, hsc. */
export function locationOf(file: string): { category: Category | null; section: string | null } {
  const parts = path.relative(BANK_DIR, file).split(path.sep)
  const category = (['admission', 'ssc', 'hsc'] as const).find((c) => c === parts[0]) ?? null
  const section = category === 'admission' && parts.length > 2 ? parts[1] : null
  return { category, section }
}

export function readJson(file: string): { data: unknown; error: string | null } {
  try {
    const text = readFileSync(file, 'utf8').replace(/^\uFEFF/, '')
    return { data: JSON.parse(text), error: null }
  } catch (e) {
    return { data: null, error: `Invalid JSON: ${(e as Error).message}` }
  }
}

export interface LoadedQuestion {
  file: string
  index: number
  question: NormalizedQuestion
}

/** Parses and validates every question file. Accepts `[...]` or `{ "defaults": {...}, "questions": [...] }`. */
export function loadQuestionBank(files = walkJson(BANK_DIR)) {
  const valid: LoadedQuestion[] = []
  const errors: Issue[] = []
  const warnings: Issue[] = []
  let total = 0

  for (const file of files) {
    const r = rel(file)
    const location = locationOf(file)
    if (!location.category) {
      errors.push({ file: r, index: null, questionId: null, message: 'File must be inside admission/bup, admission/varsity, ssc or hsc' })
      continue
    }
    if (location.category === 'admission' && !location.section) {
      errors.push({ file: r, index: null, questionId: null, message: 'Admission files must be inside admission/bup or admission/varsity' })
      continue
    }
    const { data, error } = readJson(file)
    if (error) {
      errors.push({ file: r, index: null, questionId: null, message: error })
      continue
    }
    let list: unknown[]
    let defaults: Record<string, unknown> = {}
    if (Array.isArray(data)) list = data
    else if (data && typeof data === 'object' && Array.isArray((data as Record<string, unknown>).questions)) {
      list = (data as { questions: unknown[] }).questions
      const d = (data as Record<string, unknown>).defaults
      if (d && typeof d === 'object' && !Array.isArray(d)) defaults = d as Record<string, unknown>
    } else {
      errors.push({ file: r, index: null, questionId: null, message: 'Expected an array of questions or {"questions": [...]}' })
      continue
    }
    if (location.category && defaults.exam_category === undefined && defaults.category === undefined) {
      defaults = { exam_category: location.category, ...defaults }
    }
    if (location.section && defaults.section === undefined) defaults = { section: location.section, ...defaults }

    list.forEach((raw, i) => {
      total++
      const id = raw && typeof raw === 'object' ? ((raw as Record<string, unknown>).id as string) ?? null : null
      const res = validateQuestion(raw, defaults, location)
      res.errors.forEach((m) => errors.push({ file: r, index: i + 1, questionId: id, message: m }))
      res.warnings.forEach((m) => warnings.push({ file: r, index: i + 1, questionId: id, message: m }))
      if (res.question) valid.push({ file, index: i + 1, question: res.question })
    })
  }
  return { files, total, valid, errors, warnings }
}

export function printIssues(title: string, issues: Issue[], limit = 200) {
  if (!issues.length) return
  console.log(`\n${title} (${issues.length})`)
  issues.slice(0, limit).forEach((i) => {
    const where = i.index ? ` question #${i.index}` : ''
    const id = i.questionId ? ` [${i.questionId}]` : ''
    console.log(`  - ${i.file}${where}${id}: ${i.message}`)
  })
  if (issues.length > limit) console.log(`  ... and ${issues.length - limit} more`)
}

export function getServiceClient(): SupabaseClient {
  for (const f of ['.env.development.local', '.env.local', '.env']) loadEnv({ path: path.join(ROOT, f), quiet: true })
  const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY
  if (!url || !key) {
    console.error('Missing SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY. Add them to .env.local (see question-bank/README.md).')
    process.exit(1)
  }
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
}

export function chunk<T>(list: T[], size: number): T[][] {
  const out: T[][] = []
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size))
  return out
}
