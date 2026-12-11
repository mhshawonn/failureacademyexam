/**
 * SSC / HSC subject catalog: a configurable starting list, not a claim that
 * every subject is compulsory for every student or board.
 *
 * Exams and question papers name their subject in the import JSON ("subject"),
 * using either the catalog key ("physics-1"), the Bengali name or the English
 * name. Subjects that are not in this list still work: they are shown under
 * "Other subjects", so new or optional subjects never need a code change to appear.
 */

export type Level = 'ssc' | 'hsc'
export type ExamMode = 'mcq' | 'written'
export type SubjectGroup = 'general' | 'science' | 'business' | 'humanities' | 'other'

export interface Subject {
  /** Stable URL key, unique within a level. */
  key: string
  level: Level
  group: SubjectGroup
  /** Display name (Bengali for Bengali-medium subjects). */
  name: string
  nameEn: string
  /** 1 or 2 for subjects with two papers. */
  paper: 1 | 2 | null
}

export const GROUPS: { id: SubjectGroup; label: string; labelBn: string }[] = [
  { id: 'general', label: 'General', labelBn: 'সাধারণ / আবশ্যিক' },
  { id: 'science', label: 'Science', labelBn: 'বিজ্ঞান' },
  { id: 'business', label: 'Business Studies', labelBn: 'ব্যবসায় শিক্ষা' },
  { id: 'humanities', label: 'Humanities', labelBn: 'মানবিক' },
  { id: 'other', label: 'Other subjects', labelBn: 'অন্যান্য' },
]

export const MODES: Record<ExamMode, { label: string; labelBn: string; noun: string; nounPlural: string; empty: string }> = {
  mcq: { label: 'MCQ Examination', labelBn: 'বহুনির্বাচনি পরীক্ষা', noun: 'exam', nounPlural: 'exams', empty: 'No exams available yet.' },
  written: { label: 'Written Examination', labelBn: 'লিখিত পরীক্ষা', noun: 'question paper', nounPlural: 'question papers', empty: 'No question papers available yet.' },
}

export const isMode = (v: unknown): v is ExamMode => v === 'mcq' || v === 'written'
export const isLevel = (v: unknown): v is Level => v === 'ssc' || v === 'hsc'

type Row = [key: string, group: SubjectGroup, name: string, nameEn: string, paper?: 1 | 2]

const BN_PAPER = { 1: '১ম পত্র', 2: '২য় পত্র' } as const
const EN_PAPER = { 1: '1st Paper', 2: '2nd Paper' } as const

/** Expand a two-paper subject into its 1st and 2nd paper entries. */
const papers = (key: string, group: SubjectGroup, name: string, nameEn: string): Row[] =>
  ([1, 2] as const).map((p) => [`${key}-${p}`, group, `${name} ${BN_PAPER[p]}`, `${nameEn} ${EN_PAPER[p]}`, p])

const SSC: Row[] = [
  ['bangla-1', 'general', 'বাংলা ১ম পত্র', 'Bangla 1st Paper', 1],
  ['bangla-2', 'general', 'বাংলা ২য় পত্র', 'Bangla 2nd Paper', 2],
  ['english-1', 'general', 'English 1st Paper', 'English 1st Paper', 1],
  ['english-2', 'general', 'English 2nd Paper', 'English 2nd Paper', 2],
  ['math', 'general', 'গণিত', 'Mathematics'],
  ['ict', 'general', 'তথ্য ও যোগাযোগ প্রযুক্তি', 'ICT'],
  ['bgs', 'general', 'বাংলাদেশ ও বিশ্বপরিচয়', 'Bangladesh and Global Studies'],
  ['religion', 'general', 'ধর্ম ও নৈতিক শিক্ষা', 'Religion and Moral Education'],
  ['science', 'general', 'বিজ্ঞান', 'Science'],
  ['physical-education', 'general', 'শারীরিক শিক্ষা ও স্বাস্থ্য', 'Physical Education and Health'],
  ['career-education', 'general', 'কর্ম ও জীবনমুখী শিক্ষা', 'Career Education'],
  ['physics', 'science', 'পদার্থবিজ্ঞান', 'Physics'],
  ['chemistry', 'science', 'রসায়ন', 'Chemistry'],
  ['biology', 'science', 'জীববিজ্ঞান', 'Biology'],
  ['higher-math', 'science', 'উচ্চতর গণিত', 'Higher Mathematics'],
  ['accounting', 'business', 'হিসাববিজ্ঞান', 'Accounting'],
  ['finance-banking', 'business', 'ফিন্যান্স ও ব্যাংকিং', 'Finance and Banking'],
  ['business-entrepreneurship', 'business', 'ব্যবসায় উদ্যোগ', 'Business Entrepreneurship'],
  ['geography', 'humanities', 'ভূগোল ও পরিবেশ', 'Geography and Environment'],
  ['history', 'humanities', 'বাংলাদেশের ইতিহাস ও বিশ্বসভ্যতা', 'History of Bangladesh and World Civilisation'],
  ['civics', 'humanities', 'পৌরনীতি ও নাগরিকতা', 'Civics and Citizenship'],
  ['economics', 'humanities', 'অর্থনীতি', 'Economics'],
  ['agriculture', 'humanities', 'কৃষিশিক্ষা', 'Agriculture Studies'],
  ['home-science', 'humanities', 'গার্হস্থ্য বিজ্ঞান', 'Home Science'],
]

const HSC: Row[] = [
  ['bangla-1', 'general', 'বাংলা ১ম পত্র', 'Bangla 1st Paper', 1],
  ['bangla-2', 'general', 'বাংলা ২য় পত্র', 'Bangla 2nd Paper', 2],
  ['english-1', 'general', 'English 1st Paper', 'English 1st Paper', 1],
  ['english-2', 'general', 'English 2nd Paper', 'English 2nd Paper', 2],
  ['ict', 'general', 'তথ্য ও যোগাযোগ প্রযুক্তি', 'ICT'],
  ...papers('physics', 'science', 'পদার্থবিজ্ঞান', 'Physics'),
  ...papers('chemistry', 'science', 'রসায়ন', 'Chemistry'),
  ...papers('biology', 'science', 'জীববিজ্ঞান', 'Biology'),
  ...papers('higher-math', 'science', 'উচ্চতর গণিত', 'Higher Mathematics'),
  ...papers('accounting', 'business', 'হিসাববিজ্ঞান', 'Accounting'),
  ...papers('management', 'business', 'ব্যবসায় সংগঠন ও ব্যবস্থাপনা', 'Business Organisation and Management'),
  ...papers('finance', 'business', 'ফিন্যান্স, ব্যাংকিং ও বিমা', 'Finance, Banking and Insurance'),
  ...papers('production-marketing', 'business', 'উৎপাদন ব্যবস্থাপনা ও বিপণন', 'Production Management and Marketing'),
  ...papers('civics', 'humanities', 'পৌরনীতি ও সুশাসন', 'Civics and Good Governance'),
  ...papers('economics', 'humanities', 'অর্থনীতি', 'Economics'),
  ...papers('history', 'humanities', 'ইতিহাস', 'History'),
  ...papers('islamic-history', 'humanities', 'ইসলামের ইতিহাস ও সংস্কৃতি', 'Islamic History and Culture'),
  ...papers('sociology', 'humanities', 'সমাজবিজ্ঞান', 'Sociology'),
  ...papers('social-work', 'humanities', 'সমাজকর্ম', 'Social Work'),
  ...papers('geography', 'humanities', 'ভূগোল', 'Geography'),
  ...papers('logic', 'humanities', 'যুক্তিবিদ্যা', 'Logic'),
]

const build = (level: Level, rows: Row[]): Subject[] => rows.map(([key, group, name, nameEn, paper]) => ({ key, level, group, name, nameEn, paper: paper ?? null }))

export const SUBJECTS: Record<Level, Subject[]> = { ssc: build('ssc', SSC), hsc: build('hsc', HSC) }

const norm = (s: string) => s.normalize('NFC').toLowerCase().replace(/[\s,._-]+/g, ' ').trim()

/** Resolve an exam's "subject" (key, Bengali or English name) to a catalog subject. */
export function findSubject(level: Level, value: string | null | undefined): Subject | null {
  if (!value) return null
  const v = norm(value)
  return SUBJECTS[level].find((s) => s.key === value || norm(s.key) === v || norm(s.name) === v || norm(s.nameEn) === v) ?? null
}

/** Stable URL key for a subject that is not in the catalog. */
export function otherSubjectKey(name: string): string {
  let h = 5381
  for (const ch of name.normalize('NFC')) h = ((h * 33) ^ ch.codePointAt(0)!) >>> 0
  return `other-${h.toString(36)}`
}

/** Catalog subject, or a synthetic "Other subjects" entry for names not in the list. */
export function subjectFor(level: Level, value: string | null | undefined): Subject {
  const found = findSubject(level, value)
  if (found) return found
  const name = value?.trim() || 'Uncategorised'
  return { key: otherSubjectKey(name), level, group: 'other', name, nameEn: name, paper: null }
}
