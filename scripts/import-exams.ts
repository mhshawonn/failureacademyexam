import path from 'node:path'
import { validateExam, type NormalizedExam } from '../lib/question-bank/schema'
import { findSubject } from '../lib/exams/subjects'
import { EXAMS_DIR, ROOT, chunk, flag, getServiceClient, readJson, rel, walkJson } from './lib/bank'

/**
 * Usage:
 *   npm run import:exams                       create/update every exam under question-bank/exams/
 *   npm run import:exams -- --dry-run          check everything, write nothing
 *   npm run import:exams -- path/to/exam.json  only these files
 * Exams are matched by "slug": re-running updates the exam and its question list.
 * Questions are never modified or deleted by this script.
 */
const DRY_RUN = flag('dry-run')
const round2 = (n: number) => Math.round(n * 100) / 100

const explicit = process.argv
  .slice(2)
  .filter((a) => !a.startsWith('--'))
  .flatMap((a) => {
    const p = path.resolve(ROOT, a)
    return p.endsWith('.json') ? [p] : walkJson(p, new Set())
  })
const files = explicit.length ? explicit : walkJson(EXAMS_DIR, new Set())

async function main() {
  console.log(`Exam import${DRY_RUN ? ' (DRY RUN - nothing will be written)' : ''}`)
  const supabase = getServiceClient()
  const results: { file: string; slug?: string; status: 'created' | 'updated' | 'failed'; messages: string[] }[] = []
  const slugs = new Map<string, string>()

  for (const file of files) {
    const r = rel(file)
    const { data, error } = readJson(file)
    if (error) {
      results.push({ file: r, status: 'failed', messages: [error] })
      continue
    }
    const list = Array.isArray(data) ? data : [data]
    for (const raw of list) {
      const { exam, errors, warnings } = validateExam(raw)
      if (!exam) {
        results.push({ file: r, status: 'failed', messages: errors })
        continue
      }
      if (slugs.has(exam.slug)) {
        results.push({ file: r, slug: exam.slug, status: 'failed', messages: [`Slug "${exam.slug}" is also defined in ${slugs.get(exam.slug)}`] })
        continue
      }
      slugs.set(exam.slug, r)
      results.push(await importExam(supabase, r, exam, warnings))
    }
  }

  console.log('')
  for (const res of results) {
    const label = res.status === 'failed' ? 'FAILED ' : DRY_RUN ? `OK (${res.status === 'created' ? 'new' : 'update'})` : res.status.toUpperCase()
    console.log(`${label.padEnd(14)} ${res.slug ?? ''}  ${res.file}`)
    res.messages.forEach((m) => console.log(`               - ${m}`))
  }
  const count = (s: string) => results.filter((x) => x.status === s).length
  console.log(`\nExam summary${DRY_RUN ? ' (dry run)' : ''}`)
  console.log(`  Files scanned:  ${files.length}`)
  console.log(`  ${DRY_RUN ? 'Would create' : 'Created'}:${' '.repeat(DRY_RUN ? 3 : 8)}${count('created')}`)
  console.log(`  ${DRY_RUN ? 'Would update' : 'Updated'}:${' '.repeat(DRY_RUN ? 3 : 8)}${count('updated')}`)
  console.log(`  Failed:         ${count('failed')}`)
  process.exit(count('failed') ? 1 : 0)
}

async function importExam(supabase: ReturnType<typeof getServiceClient>, file: string, exam: NormalizedExam, warnings: string[]) {
  const messages = [...warnings]
  // SSC / HSC portals list exams by catalog subject; unknown names still work, under "Other subjects".
  if ((exam.category === 'ssc' || exam.category === 'hsc') && !findSubject(exam.category, exam.subject)) {
    messages.push(`Subject "${exam.subject ?? ''}" is not in the ${exam.category.toUpperCase()} catalog (lib/exams/subjects.ts): it will be listed under "Other subjects"`)
  }
  const fail = (m: string) => ({ file, slug: exam.slug, status: 'failed' as const, messages: [...messages, m] })

  const uids = exam.questions.map((q) => q.id)
  const found = new Map<string, { id: string; category: string; section: string | null; marks: number }>()
  for (const ids of chunk(uids, 100)) {
    const { data, error } = await supabase.from('questions').select('id, question_uid, category, section, marks').in('question_uid', ids)
    if (error) return fail(`Database error: ${error.message}`)
    data.forEach((q) => found.set(q.question_uid, { ...q, marks: Number(q.marks) }))
  }
  const missing = uids.filter((u) => !found.has(u))
  if (missing.length) return fail(`${missing.length} question id(s) not found in the database (import them first): ${missing.slice(0, 15).join(', ')}${missing.length > 15 ? ' ...' : ''}`)

  const mismatched = uids.filter((u) => {
    const q = found.get(u)!
    return q.category !== exam.category || (exam.category === 'admission' && q.section !== exam.section)
  })
  if (mismatched.length) {
    return fail(`${mismatched.length} question(s) belong to a different category/section than this ${exam.category}${exam.section ? `/${exam.section}` : ''} exam: ${mismatched.slice(0, 10).join(', ')}`)
  }

  // Per-question marks: exam entry override > exam positive_marks.
  const items = exam.questions.map((q, i) => ({
    question_id: found.get(q.id)!.id,
    question_order: i + 1,
    marks: q.marks ?? exam.positive_marks,
  }))
  const computedTotal = round2(items.reduce((s, it) => s + it.marks, 0))
  if (exam.total_marks !== null && round2(exam.total_marks) !== computedTotal) {
    return fail(`"total_marks" is ${exam.total_marks} but the questions add up to ${computedTotal}. Fix total_marks or remove it to calculate automatically.`)
  }

  const { data: existing, error: lookupError } = await supabase.from('exams').select('id').eq('slug', exam.slug).maybeSingle()
  if (lookupError) return fail(`Database error: ${lookupError.message}`)
  const status = existing ? ('updated' as const) : ('created' as const)
  messages.push(`${items.length} questions, ${computedTotal} marks, -${exam.negative_marks} per wrong answer, ${exam.duration_seconds / 60} min, ${exam.is_published ? 'published' : 'draft (not visible)'}`)
  if (DRY_RUN) return { file, slug: exam.slug, status, messages }

  const row = {
    slug: exam.slug,
    title: exam.title,
    description: exam.description,
    category: exam.category,
    section: exam.section,
    subject: exam.subject,
    chapter: exam.chapter,
    exam_type: exam.exam_type,
    duration_seconds: exam.duration_seconds,
    positive_marks: exam.positive_marks,
    negative_marks: exam.negative_marks,
    total_marks: computedTotal,
    instructions: exam.instructions,
    is_published: exam.is_published,
    updated_at: new Date().toISOString(),
  }
  const saved = await supabase.from('exams').upsert(row, { onConflict: 'slug' }).select('id').single()
  if (saved.error) return fail(`Could not save exam: ${saved.error.message}`)
  const linked = await supabase.rpc('replace_exam_questions', { p_exam_id: saved.data.id, p_items: items })
  if (linked.error) return fail(`Could not save the question list: ${linked.error.message}`)
  return { file, slug: exam.slug, status, messages }
}

main().catch((e) => {
  console.error(`\nImport aborted: ${(e as Error).message}`)
  process.exit(1)
})
