import type { AnswerMap, ExamResult, ReviewItem } from './types'

export interface KeyedQuestion {
  id: string
  marks: number
  correctAnswer: string
  explanationBn: string | null
  explanationEn: string | null
}

const toCents = (n: number) => Math.round(n * 100)
const fromCents = (n: number) => n / 100

/**
 * Final Score = Σ(marks of correct answers) − (incorrect answers × negative marks).
 * Unanswered questions score zero. Integer hundredths avoid floating-point drift.
 */
export function scoreExam(questions: KeyedQuestion[], answers: AnswerMap, negativeMarks: number): ExamResult {
  const negCents = toCents(negativeMarks)
  let positive = 0
  let correct = 0
  let incorrect = 0
  let total = 0
  const review: ReviewItem[] = questions.map((q) => {
    const marks = toCents(q.marks)
    total += marks
    const selected = answers[q.id] ?? null
    let status: ReviewItem['status'] = 'unanswered'
    let awarded = 0
    if (selected !== null) {
      if (selected === q.correctAnswer) {
        status = 'correct'
        correct++
        positive += marks
        awarded = marks
      } else {
        status = 'incorrect'
        incorrect++
        awarded = -negCents
      }
    }
    return {
      questionId: q.id,
      selected,
      correctAnswer: q.correctAnswer,
      status,
      marksAwarded: fromCents(awarded),
      explanationBn: q.explanationBn,
      explanationEn: q.explanationEn,
    }
  })
  const negative = incorrect * negCents
  const attempted = correct + incorrect
  return {
    score: fromCents(positive - negative),
    totalMarks: fromCents(total),
    correct,
    incorrect,
    unanswered: questions.length - attempted,
    positiveTotal: fromCents(positive),
    negativeTotal: fromCents(negative),
    accuracy: attempted ? Math.round((correct / attempted) * 1000) / 10 : 0,
    negativeMarks,
    review,
  }
}

export function formatMarks(n: number) {
  return Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/0$/, '')
}

export function formatDuration(seconds: number) {
  const h = Math.floor(seconds / 3600)
  const m = Math.round((seconds % 3600) / 60)
  if (h && m) return `${h} hr ${m} min`
  if (h) return `${h} hr`
  return `${m} min`
}
