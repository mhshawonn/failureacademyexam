import { stemHash } from '../lib/question-bank/schema'
import { loadQuestionBank, printIssues, rel, flag } from './lib/bank'
import type { Issue } from '../lib/question-bank/schema'

/** Offline check of every question file. No database access. */
const { files, total, valid, errors, warnings } = loadQuestionBank()

const duplicates: Issue[] = []
const byUid = new Map<string, string>()
const byStem = new Map<string, string>()
for (const { file, index, question } of valid) {
  const where = `${rel(file)} #${index}`
  const prevUid = byUid.get(question.question_uid)
  if (prevUid) duplicates.push({ file: rel(file), index, questionId: question.question_uid, message: `Duplicate id, first seen at ${prevUid}` })
  else byUid.set(question.question_uid, where)
  const h = stemHash(question)
  const prevStem = byStem.get(h)
  if (prevStem) duplicates.push({ file: rel(file), index, questionId: question.question_uid, message: `Same question text and options as ${prevStem}` })
  else byStem.set(h, `${where} [${question.question_uid}]`)
}

printIssues('Errors', errors)
printIssues('Duplicates', duplicates)
if (flag('warnings')) printIssues('Warnings', warnings)
else if (warnings.length) console.log(`\n${warnings.length} warnings hidden (run with --warnings to show them)`)

console.log('\nValidation summary')
console.log(`  Files scanned:     ${files.length}`)
console.log(`  Questions found:   ${total}`)
console.log(`  Valid:             ${valid.length - duplicates.length}`)
console.log(`  Invalid:           ${total - valid.length}`)
console.log(`  Duplicates:        ${duplicates.length}`)

process.exit(errors.length || duplicates.length ? 1 : 0)
