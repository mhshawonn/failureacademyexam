import 'server-only'
import { getServerSupabase } from '@/lib/supabase/admin'
import type { KeyedQuestion } from './scoring'
import type { ExamForTaking, ExamSummary, PublicOption } from './types'

const EXAM_COLUMNS =
  'id, slug, title, description, category, section, subject, chapter, exam_type, duration_seconds, positive_marks, negative_marks, total_marks, instructions'

export const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/

type ExamRow = {
  id: string
  slug: string
  title: string
  description: string | null
  category: ExamSummary['category']
  section: string | null
  subject: string | null
  chapter: string | null
  exam_type: ExamSummary['examType']
  duration_seconds: number
  positive_marks: number | string
  negative_marks: number | string
  total_marks: number | string
  instructions: unknown
}

function toSummary(row: ExamRow, questionCount: number): ExamSummary {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    description: row.description,
    category: row.category,
    section: row.section,
    subject: row.subject,
    chapter: row.chapter,
    examType: row.exam_type,
    durationSeconds: row.duration_seconds,
    positiveMarks: Number(row.positive_marks),
    negativeMarks: Number(row.negative_marks),
    totalMarks: Number(row.total_marks),
    instructions: Array.isArray(row.instructions) ? row.instructions.filter((s): s is string => typeof s === 'string') : [],
    questionCount,
  }
}

export async function getPublishedExams(): Promise<ExamSummary[]> {
  const { data, error } = await getServerSupabase()
    .from('exams')
    .select(`${EXAM_COLUMNS}, exam_questions(count)`)
    .eq('is_published', true)
    .order('category')
    .order('created_at', { ascending: false })
  if (error) throw new Error(`Could not load examinations: ${error.message}`)
  return (data as (ExamRow & { exam_questions: { count: number }[] })[])
    .map((row) => toSummary(row, row.exam_questions?.[0]?.count ?? 0))
    .filter((e) => e.questionCount > 0)
}

type QuestionJoin = {
  question_order: number
  marks: number | string
  questions: {
    id: string
    subject: string
    question_bn: string | null
    question_en: string | null
    image_url: string | null
    options: PublicOption[]
    question_assets: { asset_url: string; asset_type: string; caption_bn: string | null; caption_en: string | null; sort_order: number }[]
  } | null
}

export async function getExamForTaking(slug: string): Promise<ExamForTaking | null> {
  if (!SLUG_RE.test(slug)) return null
  const supabase = getServerSupabase()
  const { data: exam, error } = await supabase.from('exams').select(EXAM_COLUMNS).eq('slug', slug).eq('is_published', true).maybeSingle()
  if (error) throw new Error(`Could not load the examination: ${error.message}`)
  if (!exam) return null

  // Answer keys and explanations are deliberately not selected here.
  const { data: rows, error: qError } = await supabase
    .from('exam_questions')
    .select(
      'question_order, marks, questions(id, subject, question_bn, question_en, image_url, options, question_assets(asset_url, asset_type, caption_bn, caption_en, sort_order))',
    )
    .eq('exam_id', exam.id)
    .order('question_order')
  if (qError) throw new Error(`Could not load questions: ${qError.message}`)

  const questions = (rows as unknown as QuestionJoin[])
    .filter((r) => r.questions)
    .map((r) => {
      const q = r.questions!
      return {
        id: q.id,
        order: r.question_order,
        marks: Number(r.marks),
        subject: q.subject,
        questionBn: q.question_bn,
        questionEn: q.question_en,
        imageUrl: q.image_url,
        options: q.options.map((o) => ({ id: o.id, bn: o.bn, en: o.en, image_url: o.image_url })),
        assets: [...(q.question_assets ?? [])]
          .sort((a, b) => a.sort_order - b.sort_order)
          .map((a) => ({ url: a.asset_url, type: a.asset_type, captionBn: a.caption_bn, captionEn: a.caption_en })),
      }
    })

  return { ...toSummary(exam as ExamRow, questions.length), questions }
}

/** Server-side answer key, used only for scoring after submission. */
export async function getAnswerKey(slug: string) {
  if (!SLUG_RE.test(slug)) return null
  const supabase = getServerSupabase()
  const { data: exam, error } = await supabase.from('exams').select('id, negative_marks').eq('slug', slug).eq('is_published', true).maybeSingle()
  if (error) throw new Error(error.message)
  if (!exam) return null
  const { data: rows, error: qError } = await supabase
    .from('exam_questions')
    .select('marks, questions(id, options, correct_answer, explanation_bn, explanation_en)')
    .eq('exam_id', exam.id)
    .order('question_order')
  if (qError) throw new Error(qError.message)
  type Row = { marks: number | string; questions: { id: string; options: PublicOption[]; correct_answer: string; explanation_bn: string | null; explanation_en: string | null } | null }
  const questions = (rows as unknown as Row[])
    .filter((r) => r.questions)
    .map((r) => ({
      id: r.questions!.id,
      marks: Number(r.marks),
      correctAnswer: r.questions!.correct_answer,
      explanationBn: r.questions!.explanation_bn,
      explanationEn: r.questions!.explanation_en,
      optionIds: r.questions!.options.map((o) => o.id),
    }))
  return { negativeMarks: Number(exam.negative_marks), questions: questions as (KeyedQuestion & { optionIds: string[] })[] }
}
