export type ExamCategory = 'admission' | 'ssc' | 'hsc'

export interface ExamSummary {
  id: string
  slug: string
  title: string
  description: string | null
  category: ExamCategory
  section: string | null
  subject: string | null
  chapter: string | null
  examType: 'subject' | 'chapter' | 'full' | 'model'
  durationSeconds: number
  positiveMarks: number
  negativeMarks: number
  totalMarks: number
  instructions: string[]
  questionCount: number
}

export interface PublicOption {
  id: string
  bn?: string
  en?: string
  image_url?: string
}

export interface PublicAsset {
  url: string
  type: string
  captionBn: string | null
  captionEn: string | null
}

/** Question payload sent to the browser. Never contains the answer key or explanations. */
export interface PublicQuestion {
  id: string
  order: number
  marks: number
  subject: string
  questionBn: string | null
  questionEn: string | null
  imageUrl: string | null
  options: PublicOption[]
  assets: PublicAsset[]
}

export interface ExamForTaking extends ExamSummary {
  questions: PublicQuestion[]
}

export type AnswerMap = Record<string, string>

export type ReviewStatus = 'correct' | 'incorrect' | 'unanswered'

export interface ReviewItem {
  questionId: string
  selected: string | null
  correctAnswer: string
  status: ReviewStatus
  marksAwarded: number
  explanationBn: string | null
  explanationEn: string | null
}

export interface ExamResult {
  score: number
  totalMarks: number
  correct: number
  incorrect: number
  unanswered: number
  positiveTotal: number
  negativeTotal: number
  accuracy: number
  negativeMarks: number
  review: ReviewItem[]
}

export const CATEGORY_LABELS: Record<ExamCategory, string> = {
  admission: 'Admission',
  ssc: 'SSC',
  hsc: 'HSC',
}

export const SECTION_LABELS: Record<string, string> = {
  bup: 'BUP',
  varsity: 'Varsity',
}

export const EXAM_TYPE_LABELS: Record<ExamSummary['examType'], string> = {
  subject: 'Subject',
  chapter: 'Chapter',
  full: 'Full Syllabus',
  model: 'Model Test',
}
