import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { contentHash, stemHash, type Issue, type NormalizedQuestion } from '../lib/question-bank/schema'
import { BANK_DIR, chunk, flag, getServiceClient, loadQuestionBank, printIssues, rel, walkJson, ROOT, type LoadedQuestion } from './lib/bank'

/**
 * Usage:
 *   npm run import:questions                      import every file under question-bank/
 *   npm run import:questions -- --dry-run         validate + compare with the database, write nothing
 *   npm run import:questions -- path/to/file.json only these files
 *   --update            overwrite already-imported ids whose JSON changed (otherwise they are skipped)
 *   --allow-duplicates  import questions whose text+options match an existing question under another id
 */
const DRY_RUN = flag('dry-run')
const UPDATE = flag('update')
const ALLOW_DUPLICATES = flag('allow-duplicates')
const BUCKET = 'question-assets'

const explicitFiles = process.argv
  .slice(2)
  .filter((a) => !a.startsWith('--'))
  .flatMap((a) => {
    const p = path.resolve(ROOT, a)
    return p.endsWith('.json') ? [p] : walkJson(p)
  })

async function main() {
  console.log(`Question import${DRY_RUN ? ' (DRY RUN - nothing will be written)' : ''}`)
  const bank = loadQuestionBank(explicitFiles.length ? explicitFiles : undefined)
  const failed: Issue[] = [...bank.errors.filter((e) => e.index !== null)]
  const fileErrors = bank.errors.filter((e) => e.index === null)
  const skipped: Issue[] = []
  const issue = (q: LoadedQuestion, message: string): Issue => ({ file: rel(q.file), index: q.index, questionId: q.question.question_uid, message })

  // Duplicates inside the files being imported
  const candidates: (LoadedQuestion & { hash: string; stem: string })[] = []
  const seenUid = new Map<string, LoadedQuestion>()
  const seenStem = new Map<string, LoadedQuestion>()
  for (const q of bank.valid) {
    const stem = stemHash(q.question)
    const uidPrev = seenUid.get(q.question.question_uid)
    if (uidPrev) {
      failed.push(issue(q, `Duplicate id in source files (first at ${rel(uidPrev.file)} #${uidPrev.index})`))
      continue
    }
    const stemPrev = seenStem.get(stem)
    if (stemPrev && !ALLOW_DUPLICATES) {
      skipped.push(issue(q, `Duplicate question: same text and options as [${stemPrev.question.question_uid}] in ${rel(stemPrev.file)} #${stemPrev.index}`))
      continue
    }
    seenUid.set(q.question.question_uid, q)
    seenStem.set(stem, q)
    candidates.push({ ...q, hash: contentHash(q.question), stem })
  }

  const supabase = getServiceClient()

  const existingByUid = new Map<string, { id: string; content_hash: string }>()
  for (const ids of chunk(candidates.map((c) => c.question.question_uid), 100)) {
    const { data, error } = await supabase.from('questions').select('id, question_uid, content_hash').in('question_uid', ids)
    if (error) throw new Error(`Could not read existing questions: ${error.message}`)
    data.forEach((r) => existingByUid.set(r.question_uid, r))
  }
  const existingByStem = new Map<string, string>()
  for (const stems of chunk([...new Set(candidates.map((c) => c.stem))], 100)) {
    const { data, error } = await supabase.from('questions').select('question_uid, stem_hash').in('stem_hash', stems)
    if (error) throw new Error(`Could not read existing questions: ${error.message}`)
    data.forEach((r) => existingByStem.set(r.stem_hash, r.question_uid))
  }

  const toInsert: typeof candidates = []
  const toUpdate: (typeof candidates[number] & { dbId: string })[] = []
  let unchanged = 0
  for (const c of candidates) {
    const existing = existingByUid.get(c.question.question_uid)
    if (existing) {
      if (existing.content_hash === c.hash) {
        unchanged++
        continue
      }
      if (UPDATE) toUpdate.push({ ...c, dbId: existing.id })
      else skipped.push(issue(c, 'Already imported with different content. Not changed (re-run with --update to overwrite)'))
      continue
    }
    const stemOwner = existingByStem.get(c.stem)
    if (stemOwner && !ALLOW_DUPLICATES) {
      skipped.push(issue(c, `Duplicate question: matches existing [${stemOwner}] in the database`))
      continue
    }
    toInsert.push(c)
  }

  // Local images/diagrams are uploaded to Supabase Storage; URLs are kept as-is.
  const uploaded = new Map<string, string>()
  let bucketReady = false
  async function resolveAsset(url: string, sourceFile: string, q: NormalizedQuestion): Promise<string> {
    if (/^https?:\/\//i.test(url) || url.startsWith('/')) return url
    const local = path.resolve(path.dirname(sourceFile), url)
    if (!local.startsWith(BANK_DIR + path.sep)) throw new Error(`Asset "${url}" must be inside question-bank/`)
    if (!existsSync(local)) throw new Error(`Asset file not found: ${rel(local)}`)
    if (DRY_RUN) return url
    if (uploaded.has(local)) return uploaded.get(local)!
    if (!bucketReady) {
      const { data } = await supabase.storage.getBucket(BUCKET)
      if (!data) {
        const { error } = await supabase.storage.createBucket(BUCKET, { public: true, fileSizeLimit: '5MB' })
        if (error && !/already exists/i.test(error.message)) throw new Error(`Could not create storage bucket: ${error.message}`)
      }
      bucketReady = true
    }
    const bytes = readFileSync(local)
    const ext = path.extname(local).toLowerCase()
    const types: Record<string, string> = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml' }
    if (!types[ext]) throw new Error(`Unsupported asset type "${ext}" (png, jpg, webp, gif, svg)`)
    const key = `${q.category}/${q.section ?? 'general'}/${createHash('sha256').update(bytes).digest('hex').slice(0, 20)}${ext}`
    const { error } = await supabase.storage.from(BUCKET).upload(key, bytes, { contentType: types[ext], upsert: true })
    if (error) throw new Error(`Upload failed for ${rel(local)}: ${error.message}`)
    const publicUrl = supabase.storage.from(BUCKET).getPublicUrl(key).data.publicUrl
    uploaded.set(local, publicUrl)
    return publicUrl
  }

  async function toRow(c: (typeof candidates)[number]) {
    const q = c.question
    const options = []
    for (const o of q.options) options.push(o.image_url ? { ...o, image_url: await resolveAsset(o.image_url, c.file, q) } : o)
    const assets = []
    for (const a of q.assets) assets.push({ ...a, url: await resolveAsset(a.url, c.file, q) })
    const row = {
      question_uid: q.question_uid,
      category: q.category,
      section: q.section,
      subject: q.subject,
      chapter: q.chapter,
      year: q.year,
      question_type: q.question_type,
      question_bn: q.question_bn,
      question_en: q.question_en,
      options,
      correct_answer: q.correct_answer,
      explanation_bn: q.explanation_bn,
      explanation_en: q.explanation_en,
      image_url: q.image_url ? await resolveAsset(q.image_url, c.file, q) : null,
      marks: q.marks,
      tags: q.tags,
      content_hash: c.hash,
      stem_hash: c.stem,
      source_file: path.relative(BANK_DIR, c.file),
    }
    return { row, assets }
  }

  const prepared: { c: (typeof candidates)[number]; row: Awaited<ReturnType<typeof toRow>>['row']; assets: Awaited<ReturnType<typeof toRow>>['assets'] }[] = []
  const preparedUpdates: (typeof prepared[number] & { dbId: string })[] = []
  for (const c of toInsert) {
    try {
      prepared.push({ c, ...(await toRow(c)) })
    } catch (e) {
      failed.push(issue(c, (e as Error).message))
    }
  }
  for (const c of toUpdate) {
    try {
      preparedUpdates.push({ c, dbId: c.dbId, ...(await toRow(c)) })
    } catch (e) {
      failed.push(issue(c, (e as Error).message))
    }
  }

  let inserted = 0
  let updated = 0
  const insertAssets = async (questionId: string, assets: (typeof prepared)[number]['assets']) => {
    if (!assets.length) return
    const { error } = await supabase.from('question_assets').upsert(
      assets.map((a, i) => ({ question_id: questionId, asset_url: a.url, asset_type: a.type ?? 'image', caption_bn: a.caption_bn ?? null, caption_en: a.caption_en ?? null, sort_order: i })),
      { onConflict: 'question_id,asset_url' },
    )
    if (error) throw new Error(`Assets not saved: ${error.message}`)
  }

  if (!DRY_RUN) {
    for (const batch of chunk(prepared, 500)) {
      const { data, error } = await supabase.from('questions').insert(batch.map((b) => b.row)).select('id, question_uid')
      if (!error && data) {
        inserted += data.length
        const idByUid = new Map(data.map((d) => [d.question_uid, d.id]))
        for (const b of batch) {
          try {
            await insertAssets(idByUid.get(b.row.question_uid)!, b.assets)
          } catch (e) {
            failed.push(issue(b.c, (e as Error).message))
          }
        }
        continue
      }
      // Retry one by one so a single bad row does not block the whole batch.
      for (const b of batch) {
        const one = await supabase.from('questions').insert(b.row).select('id').single()
        if (one.error) failed.push(issue(b.c, `Database rejected the question: ${one.error.message}`))
        else {
          inserted++
          try {
            await insertAssets(one.data.id, b.assets)
          } catch (e) {
            failed.push(issue(b.c, (e as Error).message))
          }
        }
      }
    }
    for (const u of preparedUpdates) {
      const { error } = await supabase.from('questions').update({ ...u.row, updated_at: new Date().toISOString() }).eq('id', u.dbId)
      if (error) failed.push(issue(u.c, `Update failed: ${error.message}`))
      else {
        updated++
        try {
          await insertAssets(u.dbId, u.assets)
        } catch (e) {
          failed.push(issue(u.c, (e as Error).message))
        }
      }
    }
  }

  printIssues('File errors', fileErrors)
  printIssues('Failed', failed)
  printIssues('Skipped', skipped)
  if (flag('warnings')) printIssues('Warnings', bank.warnings)

  const wouldInsert = DRY_RUN ? prepared.length : inserted
  const wouldUpdate = DRY_RUN ? preparedUpdates.length : updated
  console.log(`\nImport summary${DRY_RUN ? ' (dry run)' : ''}`)
  console.log(`  Files scanned:            ${bank.files.length}${fileErrors.length ? ` (${fileErrors.length} unreadable)` : ''}`)
  console.log(`  Questions found:          ${bank.total}`)
  console.log(`  ${DRY_RUN ? 'Would import' : 'Imported'}:${' '.repeat(DRY_RUN ? 13 : 17)}${wouldInsert}`)
  if (UPDATE) console.log(`  ${DRY_RUN ? 'Would update' : 'Updated'}:${' '.repeat(DRY_RUN ? 13 : 18)}${wouldUpdate}`)
  console.log(`  Skipped (already in DB):  ${unchanged}`)
  console.log(`  Skipped (other):          ${skipped.length}`)
  console.log(`  Failed:                   ${failed.length}`)
  if (bank.warnings.length && !flag('warnings')) console.log(`  Warnings:                 ${bank.warnings.length} (show with --warnings)`)

  const reportDir = path.join(BANK_DIR, '.reports')
  mkdirSync(reportDir, { recursive: true })
  const reportFile = path.join(reportDir, `questions-${new Date().toISOString().replace(/[:.]/g, '-')}${DRY_RUN ? '-dry-run' : ''}.json`)
  writeFileSync(
    reportFile,
    JSON.stringify({ dryRun: DRY_RUN, total: bank.total, imported: wouldInsert, updated: wouldUpdate, unchanged, skipped, failed: [...fileErrors, ...failed], warnings: bank.warnings }, null, 2),
  )
  console.log(`\nFull report: ${rel(reportFile)}`)
  process.exit(failed.length || fileErrors.length ? 1 : 0)
}

main().catch((e) => {
  console.error(`\nImport aborted: ${(e as Error).message}`)
  process.exit(1)
})
