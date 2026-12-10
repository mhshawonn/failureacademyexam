'use server'

import { getSession } from '@/lib/auth/session'
import { getAnswerKey, SLUG_RE } from '@/lib/exams/data'
import { clientIp, hitLimit, LIMITS } from '@/lib/security/rate-limit'
import { scoreExam } from '@/lib/exams/scoring'
import type { AnswerMap, ExamResult } from '@/lib/exams/types'

export type SubmitResponse = { ok: true; result: ExamResult } | { ok: false; error: string }

/** Scores a submission on the server. Nothing is stored: results are returned only to this browser. */
export async function submitExam(slug: unknown, answers: unknown): Promise<SubmitResponse> {
  // Server actions are public endpoints: authenticate and authorise here too.
  const session = await getSession()
  if (!session) return { ok: false, error: 'Your session has expired. Please log in again to submit.' }
  if (typeof slug !== 'string' || slug.length > 120 || !SLUG_RE.test(slug)) return { ok: false, error: 'Invalid examination.' }
  if (typeof answers !== 'object' || answers === null || Array.isArray(answers)) return { ok: false, error: 'Invalid answers.' }

  if (await hitLimit(LIMITS.submissions, session.userId, await clientIp())) {
    return { ok: false, error: 'Too many submissions in a short time. Please wait a minute and try again.' }
  }

  let key: Awaited<ReturnType<typeof getAnswerKey>>
  try {
    key = await getAnswerKey(slug, session.section)
  } catch {
    return { ok: false, error: 'The scoring service is temporarily unavailable. Your answers are safe, please try again.' }
  }
  if (!key) return { ok: false, error: 'This examination is no longer available.' }

  const entries = Object.entries(answers as Record<string, unknown>)
  if (entries.length > key.questions.length) return { ok: false, error: 'Invalid answers.' }
  const byId = new Map(key.questions.map((q) => [q.id, q]))
  const clean: AnswerMap = {}
  for (const [questionId, optionId] of entries) {
    const q = byId.get(questionId)
    if (!q || typeof optionId !== 'string' || optionId.length > 64 || !q.optionIds.includes(optionId)) {
      return { ok: false, error: 'Your submission contains answers that do not belong to this examination.' }
    }
    clean[questionId] = optionId
  }

  return { ok: true, result: scoreExam(key.questions, clean, key.negativeMarks) }
}
