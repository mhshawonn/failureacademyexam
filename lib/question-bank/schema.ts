import { createHash } from 'node:crypto'

export const CATEGORIES = ['admission', 'ssc', 'hsc'] as const
export const ADMISSION_SECTIONS = ['bup', 'varsity'] as const
export const EXAM_TYPES = ['subject', 'chapter', 'full', 'model'] as const
export const ASSET_TYPES = ['image', 'diagram', 'graph', 'chart', 'table', 'other'] as const

export type Category = (typeof CATEGORIES)[number]
export type AssetType = (typeof ASSET_TYPES)[number]

export const DEFAULT_NEGATIVE_MARKS: Record<string, number> = {
  'admission/bup': 0.5,
  'admission/varsity': 0.25,
  ssc: 0,
  hsc: 0,
}

export interface QuestionOption {
  id: string
  bn?: string
  en?: string
  image_url?: string
}

export interface QuestionAssetInput {
  url: string
  type?: AssetType
  caption_bn?: string
  caption_en?: string
}

export interface NormalizedQuestion {
  question_uid: string
  category: Category
  section: string | null
  subject: string
  chapter: string | null
  year: number | null
  question_type: 'mcq'
  question_bn: string | null
  question_en: string | null
  options: QuestionOption[]
  correct_answer: string
  explanation_bn: string | null
  explanation_en: string | null
  image_url: string | null
  marks: number
  tags: string[]
  assets: QuestionAssetInput[]
}

export interface Issue {
  file: string
  index: number | null
  questionId: string | null
  message: string
}

const UID_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/
const OPTION_ID_RE = /^[a-z0-9]{1,8}$/
const SECTION_RE = /^[a-z0-9-]{1,40}$/

type Raw = Record<string, unknown>

const isObject = (v: unknown): v is Raw => typeof v === 'object' && v !== null && !Array.isArray(v)

function optString(v: unknown, field: string, errors: string[], max = 20000): string | null {
  if (v === undefined || v === null) return null
  if (typeof v !== 'string') {
    errors.push(`"${field}" must be a string`)
    return null
  }
  if (v.length > max) errors.push(`"${field}" exceeds ${max} characters`)
  return v.trim() === '' ? null : v
}

function isAssetPath(v: string) {
  return /^https?:\/\//i.test(v) || v.startsWith('/') || v.startsWith('./') || v.startsWith('../') || !v.includes(':')
}

/**
 * Validates one raw question object. Text is preserved verbatim (no trimming
 * or rewriting) so Bengali, LaTeX and chemical notation survive the import.
 */
export function validateQuestion(
  raw: unknown,
  defaults: Raw,
  location: { category: Category | null; section: string | null },
): { question: NormalizedQuestion | null; errors: string[]; warnings: string[] } {
  const errors: string[] = []
  const warnings: string[] = []
  if (!isObject(raw)) return { question: null, errors: ['Question must be a JSON object'], warnings }

  const q: Raw = { ...defaults, ...raw }

  const uid = q.id ?? q.question_uid
  if (typeof uid !== 'string' || !UID_RE.test(uid)) {
    errors.push('"id" is required: letters, digits, ".", "_" or "-" (max 128), e.g. "BUP-PHY-0001"')
  }

  const category = (q.exam_category ?? q.category) as unknown
  if (typeof category !== 'string' || !CATEGORIES.includes(category as Category)) {
    errors.push(`"exam_category" must be one of: ${CATEGORIES.join(', ')}`)
  } else if (location.category && category !== location.category) {
    errors.push(`"exam_category" is "${category}" but the file is inside the "${location.category}" folder`)
  }

  let section: string | null = null
  if (q.section !== undefined && q.section !== null) {
    if (typeof q.section !== 'string' || !SECTION_RE.test(q.section)) {
      errors.push('"section" must be lowercase letters, digits or "-"')
    } else section = q.section
  }
  if (category === 'admission') {
    if (!section || !ADMISSION_SECTIONS.includes(section as (typeof ADMISSION_SECTIONS)[number])) {
      errors.push('Admission questions need "section": "bup" or "varsity"')
    }
  }
  if (location.section && section !== location.section) {
    errors.push(`"section" is "${section}" but the file is inside the "${location.section}" folder`)
  }

  const subject = optString(q.subject, 'subject', errors, 120)
  if (!subject) errors.push('"subject" is required')
  const chapter = optString(q.chapter, 'chapter', errors, 200)

  let year: number | null = null
  if (q.year !== undefined && q.year !== null) {
    if (typeof q.year !== 'number' || !Number.isInteger(q.year) || q.year < 1950 || q.year > 2100) {
      errors.push('"year" must be an integer between 1950 and 2100')
    } else year = q.year
  }

  const questionType = q.question_type ?? 'mcq'
  if (questionType !== 'mcq') errors.push('"question_type" must be "mcq"')

  const questionBn = optString(q.question_bn, 'question_bn', errors)
  const questionEn = optString(q.question_en, 'question_en', errors)
  const imageUrl = optString(q.image_url, 'image_url', errors, 2000)
  if (imageUrl && !isAssetPath(imageUrl)) errors.push('"image_url" must be an http(s) URL or a relative file path')
  if (!questionBn && !questionEn && !imageUrl) {
    errors.push('Question text is missing: provide "question_bn", "question_en" or "image_url"')
  }

  const options: QuestionOption[] = []
  if (!Array.isArray(q.options)) {
    errors.push('"options" must be an array')
  } else {
    if (q.options.length < 2 || q.options.length > 6) errors.push('"options" must contain 2 to 6 items')
    else if (q.options.length !== 4) warnings.push(`Has ${q.options.length} options (4 is the default)`)
    const seen = new Set<string>()
    q.options.forEach((opt, i) => {
      const label = `options[${i}]`
      if (!isObject(opt)) {
        errors.push(`${label} must be an object like {"id": "a", "bn": "...", "en": "..."}`)
        return
      }
      const id = opt.id
      if (typeof id !== 'string' || !OPTION_ID_RE.test(id)) {
        errors.push(`${label}.id must be lowercase letters/digits, e.g. "a"`)
        return
      }
      if (seen.has(id)) errors.push(`Duplicate option id "${id}"`)
      seen.add(id)
      const oErrors: string[] = []
      const bn = optString(opt.bn, `${label}.bn`, oErrors, 5000)
      const en = optString(opt.en, `${label}.en`, oErrors, 5000)
      const img = optString(opt.image_url, `${label}.image_url`, oErrors, 2000)
      errors.push(...oErrors)
      if (!bn && !en && !img) errors.push(`Option "${id}" is empty`)
      const clean: QuestionOption = { id }
      if (bn) clean.bn = bn
      if (en) clean.en = en
      if (img) clean.image_url = img
      options.push(clean)
    })
    const texts = options.map((o) => `${o.bn ?? ''}|${o.en ?? ''}|${o.image_url ?? ''}`)
    if (new Set(texts).size !== texts.length) errors.push('Two or more options have identical content')
  }

  const correct = q.correct_answer
  if (correct === undefined || correct === null || correct === '') {
    errors.push('Missing "correct_answer"')
  } else if (typeof correct !== 'string') {
    errors.push('"correct_answer" must be an option id string such as "b"')
  } else if (options.length > 0 && !options.some((o) => o.id === correct)) {
    errors.push(`"correct_answer" is "${correct}" but no option has that id (options: ${options.map((o) => o.id).join(', ')})`)
  }

  const explanationBn = optString(q.explanation_bn, 'explanation_bn', errors)
  const explanationEn = optString(q.explanation_en, 'explanation_en', errors)

  let marks = 1
  if (q.marks !== undefined && q.marks !== null) {
    if (typeof q.marks !== 'number' || !(q.marks > 0) || Math.round(q.marks * 100) !== q.marks * 100) {
      errors.push('"marks" must be a positive number with at most 2 decimals')
    } else marks = q.marks
  }

  const tags: string[] = []
  if (q.tags !== undefined) {
    if (!Array.isArray(q.tags) || q.tags.some((t) => typeof t !== 'string')) errors.push('"tags" must be an array of strings')
    else tags.push(...(q.tags as string[]))
  }

  const assets: QuestionAssetInput[] = []
  if (q.assets !== undefined) {
    if (!Array.isArray(q.assets)) errors.push('"assets" must be an array')
    else
      q.assets.forEach((a, i) => {
        if (!isObject(a) || typeof a.url !== 'string' || !a.url || !isAssetPath(a.url)) {
          errors.push(`assets[${i}] needs a "url" (http(s) URL or relative file path)`)
          return
        }
        const type = (a.type ?? 'image') as AssetType
        if (!ASSET_TYPES.includes(type)) errors.push(`assets[${i}].type must be one of: ${ASSET_TYPES.join(', ')}`)
        const aErrors: string[] = []
        const caption_bn = optString(a.caption_bn, `assets[${i}].caption_bn`, aErrors, 1000) ?? undefined
        const caption_en = optString(a.caption_en, `assets[${i}].caption_en`, aErrors, 1000) ?? undefined
        errors.push(...aErrors)
        assets.push({ url: a.url, type, caption_bn, caption_en })
      })
  }

  if (!explanationBn && !explanationEn) warnings.push('No explanation provided')

  if (errors.length) return { question: null, errors, warnings }

  return {
    question: {
      question_uid: uid as string,
      category: category as Category,
      section,
      subject: subject as string,
      chapter,
      year,
      question_type: 'mcq',
      question_bn: questionBn,
      question_en: questionEn,
      options,
      correct_answer: correct as string,
      explanation_bn: explanationBn,
      explanation_en: explanationEn,
      image_url: imageUrl,
      marks,
      tags,
      assets,
    },
    errors,
    warnings,
  }
}

function stableStringify(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`
  if (isObject(value)) {
    return `{${Object.keys(value)
      .filter((k) => value[k] !== undefined)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${stableStringify(value[k])}`)
      .join(',')}}`
  }
  return JSON.stringify(value)
}

const sha256 = (s: string) => createHash('sha256').update(s, 'utf8').digest('hex')

/** Fingerprint of every stored field: detects edits to an already-imported id. */
export function contentHash(q: NormalizedQuestion) {
  return sha256(stableStringify(q))
}

/** Fingerprint of the question text + options: detects the same question under different ids. */
export function stemHash(q: NormalizedQuestion) {
  const norm = (s: string | null | undefined) => (s ?? '').normalize('NFC').replace(/\s+/g, ' ').trim().toLowerCase()
  const opts = q.options.map((o) => `${norm(o.bn)}|${norm(o.en)}|${o.image_url ?? ''}`).sort()
  return sha256(stableStringify([q.category, q.section, norm(q.question_bn), norm(q.question_en), q.image_url ?? '', opts]))
}

export interface ExamQuestionRef {
  id: string
  marks: number | null
}

export interface NormalizedExam {
  slug: string
  title: string
  description: string | null
  category: Category
  section: string | null
  subject: string | null
  chapter: string | null
  exam_type: (typeof EXAM_TYPES)[number]
  duration_seconds: number
  positive_marks: number
  negative_marks: number
  total_marks: number | null
  instructions: string[]
  is_published: boolean
  questions: ExamQuestionRef[]
}

const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/
const isMark = (v: unknown) => typeof v === 'number' && v >= 0 && Math.round(v * 100) === v * 100

export function validateExam(raw: unknown): { exam: NormalizedExam | null; errors: string[]; warnings: string[] } {
  const errors: string[] = []
  const warnings: string[] = []
  if (!isObject(raw)) return { exam: null, errors: ['Exam file must contain a JSON object'], warnings }

  const slug = raw.slug
  if (typeof slug !== 'string' || !SLUG_RE.test(slug) || slug.length > 120) {
    errors.push('"slug" is required: lowercase words separated by "-", e.g. "bup-physics-model-01"')
  }
  const title = optString(raw.title, 'title', errors, 300)
  if (!title) errors.push('"title" is required')
  const description = optString(raw.description, 'description', errors, 2000)

  const category = raw.category ?? raw.exam_category
  if (typeof category !== 'string' || !CATEGORIES.includes(category as Category)) {
    errors.push(`"category" must be one of: ${CATEGORIES.join(', ')}`)
  }
  let section: string | null = null
  if (raw.section !== undefined && raw.section !== null) {
    if (typeof raw.section !== 'string' || !SECTION_RE.test(raw.section)) errors.push('"section" must be lowercase letters, digits or "-"')
    else section = raw.section
  }
  if (category === 'admission' && section !== 'bup' && section !== 'varsity') {
    errors.push('Admission exams need "section": "bup" or "varsity"')
  }

  const subject = optString(raw.subject, 'subject', errors, 120)
  const chapter = optString(raw.chapter, 'chapter', errors, 200)
  const examType = raw.exam_type ?? 'full'
  if (typeof examType !== 'string' || !EXAM_TYPES.includes(examType as NormalizedExam['exam_type'])) {
    errors.push(`"exam_type" must be one of: ${EXAM_TYPES.join(', ')}`)
  }

  let durationSeconds = 0
  if (typeof raw.duration_minutes === 'number') durationSeconds = Math.round(raw.duration_minutes * 60)
  else if (typeof raw.duration_seconds === 'number') durationSeconds = Math.round(raw.duration_seconds)
  if (durationSeconds < 60 || durationSeconds > 86400) errors.push('"duration_minutes" is required (1 to 1440)')

  const positive = raw.positive_marks ?? 1
  if (!isMark(positive) || (positive as number) <= 0) errors.push('"positive_marks" must be a positive number (max 2 decimals)')

  const key = category === 'admission' ? `admission/${section}` : String(category)
  const defaultNegative = DEFAULT_NEGATIVE_MARKS[key] ?? 0
  const negative = raw.negative_marks ?? defaultNegative
  if (!isMark(negative)) errors.push('"negative_marks" must be 0 or a positive number (max 2 decimals)')
  else if (raw.negative_marks !== undefined && negative !== defaultNegative) {
    warnings.push(`negative_marks is ${negative}; the ${key} default is ${defaultNegative}`)
  }

  let totalMarks: number | null = null
  if (raw.total_marks !== undefined && raw.total_marks !== null) {
    if (!isMark(raw.total_marks)) errors.push('"total_marks" must be a number (max 2 decimals)')
    else totalMarks = raw.total_marks as number
  }

  const instructions: string[] = []
  if (raw.instructions !== undefined) {
    if (!Array.isArray(raw.instructions) || raw.instructions.some((s) => typeof s !== 'string' || s.length > 1000)) {
      errors.push('"instructions" must be an array of strings')
    } else instructions.push(...(raw.instructions as string[]))
  }

  const published = raw.published ?? raw.is_published ?? false
  if (typeof published !== 'boolean') errors.push('"published" must be true or false')

  const questions: ExamQuestionRef[] = []
  if (!Array.isArray(raw.questions) || raw.questions.length === 0) {
    errors.push('"questions" must be a non-empty array of question ids (the array order is the exam order)')
  } else {
    const seen = new Set<string>()
    raw.questions.forEach((item, i) => {
      let id: unknown = item
      let marks: number | null = null
      if (isObject(item)) {
        id = item.id
        if (item.marks !== undefined) {
          if (!isMark(item.marks) || (item.marks as number) <= 0) errors.push(`questions[${i}].marks must be a positive number`)
          else marks = item.marks as number
        }
      }
      if (typeof id !== 'string' || !UID_RE.test(id)) {
        errors.push(`questions[${i}] must be a question id string or {"id": "...", "marks": 2}`)
        return
      }
      if (seen.has(id)) errors.push(`Question "${id}" is listed more than once`)
      seen.add(id)
      questions.push({ id, marks })
    })
  }

  if (errors.length) return { exam: null, errors, warnings }
  return {
    exam: {
      slug: slug as string,
      title: title as string,
      description,
      category: category as Category,
      section,
      subject,
      chapter,
      exam_type: examType as NormalizedExam['exam_type'],
      duration_seconds: durationSeconds,
      positive_marks: positive as number,
      negative_marks: negative as number,
      total_marks: totalMarks,
      instructions,
      is_published: published as boolean,
      questions,
    },
    errors,
    warnings,
  }
}
