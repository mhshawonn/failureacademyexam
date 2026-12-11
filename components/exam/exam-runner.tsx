'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Bookmark, ChevronLeft, ChevronRight, Eraser, Grid3x3, Loader2, Send } from 'lucide-react'
import { submitExam } from '@/app/actions/submit-exam'
import { BrandMark } from '@/components/site-header'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import type { AnswerMap, ExamForTaking, ExamResult } from '@/lib/exams/types'
import { cn } from '@/lib/utils'
import { InstructionsScreen } from './instructions-screen'
import { QuestionPalette } from './question-palette'
import { QuestionView } from './question-view'
import { ResultView } from './result-view'

type Phase = 'instructions' | 'running' | 'submitting' | 'error' | 'result'

interface SavedSession {
  v: 1
  deadline: number
  answers: AnswerMap
  marked: string[]
  visited: string[]
  current: number
}

const storageKey = (slug: string) => `exam-arena:${slug}`

function readSession(exam: ExamForTaking): SavedSession | null {
  try {
    const raw = sessionStorage.getItem(storageKey(exam.slug))
    if (!raw) return null
    const s = JSON.parse(raw) as SavedSession
    if (s.v !== 1 || typeof s.deadline !== 'number') return null
    const ids = new Set(exam.questions.map((q) => q.id))
    return {
      ...s,
      answers: Object.fromEntries(Object.entries(s.answers ?? {}).filter(([k, v]) => ids.has(k) && typeof v === 'string')),
      marked: (s.marked ?? []).filter((id) => ids.has(id)),
      visited: (s.visited ?? []).filter((id) => ids.has(id)),
      current: Math.min(Math.max(0, s.current | 0), exam.questions.length - 1),
    }
  } catch {
    return null
  }
}

function formatClock(totalSeconds: number) {
  const h = Math.floor(totalSeconds / 3600)
  const m = Math.floor((totalSeconds % 3600) / 60)
  const s = totalSeconds % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`
}

export function ExamRunner({ exam, backHref = '/portal', backLabel = 'All exams' }: { exam: ExamForTaking; backHref?: string; backLabel?: string }) {
  const [phase, setPhase] = useState<Phase>('instructions')
  const [answers, setAnswers] = useState<AnswerMap>({})
  const [marked, setMarked] = useState<Set<string>>(() => new Set())
  const [visited, setVisited] = useState<Set<string>>(() => new Set())
  const [current, setCurrent] = useState(0)
  const [deadline, setDeadline] = useState<number | null>(null)
  const [now, setNow] = useState(() => Date.now())
  const [result, setResult] = useState<ExamResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState<SavedSession | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [dir, setDir] = useState<'next' | 'prev'>('next')
  const submittingRef = useRef(false)
  const questionTopRef = useRef<HTMLDivElement>(null)

  const questions = exam.questions
  const question = questions[current]
  const locked = phase !== 'running'

  useEffect(() => {
    setSaved(readSession(exam))
  }, [exam])

  useEffect(() => {
    if (phase !== 'running' || deadline === null) return
    const session: SavedSession = { v: 1, deadline, answers, marked: [...marked], visited: [...visited], current }
    sessionStorage.setItem(storageKey(exam.slug), JSON.stringify(session))
  }, [phase, deadline, answers, marked, visited, current, exam.slug])

  const submit = useCallback(
    async (finalAnswers: AnswerMap) => {
      if (submittingRef.current) return
      submittingRef.current = true
      setConfirmOpen(false)
      setPaletteOpen(false)
      setError(null)
      // Never queue or fake a submission offline: scoring needs the server.
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        setError('You are offline. Your answers are kept on this page; reconnect to the Internet, then submit again.')
        setPhase('error')
        submittingRef.current = false
        return
      }
      setPhase('submitting')
      try {
        const res = await submitExam(exam.slug, finalAnswers)
        if (res.ok) {
          sessionStorage.removeItem(storageKey(exam.slug))
          setResult(res.result)
          setPhase('result')
          window.scrollTo({ top: 0 })
        } else {
          setError(res.error)
          setPhase('error')
          submittingRef.current = false
        }
      } catch {
        setError('Could not reach the server. Your answers are locked in and safe. Check your connection and retry.')
        setPhase('error')
        submittingRef.current = false
      }
    },
    [exam.slug],
  )

  // A submission blocked by a lost connection is retried as soon as the browser is back online.
  useEffect(() => {
    if (phase !== 'error') return
    const retry = () => submit(answers)
    window.addEventListener('online', retry, { once: true })
    return () => window.removeEventListener('online', retry)
  }, [phase, answers, submit])

  useEffect(() => {
    if (phase !== 'running' || deadline === null) return
    const id = window.setInterval(() => setNow(Date.now()), 250)
    return () => window.clearInterval(id)
  }, [phase, deadline])

  useEffect(() => {
    if (phase === 'running' && deadline !== null && now >= deadline) submit(answers)
  }, [phase, deadline, now, answers, submit])

  useEffect(() => {
    if (phase !== 'running') return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [phase])

  const goTo = useCallback(
    (index: number) => {
      const next = Math.min(Math.max(0, index), questions.length - 1)
      setDir(next >= current ? 'next' : 'prev')
      setCurrent(next)
      setVisited((v) => (v.has(questions[next].id) ? v : new Set(v).add(questions[next].id)))
      setPaletteOpen(false)
      questionTopRef.current?.scrollIntoView({ block: 'start' })
    },
    [questions, current],
  )

  const resetState = () => {
    submittingRef.current = false
    setAnswers({})
    setMarked(new Set())
    setVisited(new Set())
    setCurrent(0)
    setResult(null)
    setError(null)
    setDeadline(null)
  }

  const start = () => {
    sessionStorage.removeItem(storageKey(exam.slug))
    setSaved(null)
    resetState()
    const startAt = Date.now()
    setNow(startAt)
    setDeadline(startAt + exam.durationSeconds * 1000)
    setVisited(new Set([questions[0].id]))
    setPhase('running')
    window.scrollTo({ top: 0 })
  }

  const resume = () => {
    const s = readSession(exam)
    setSaved(null)
    if (!s) return start()
    setAnswers(s.answers)
    setMarked(new Set(s.marked))
    setVisited(new Set([...s.visited, questions[s.current].id]))
    setCurrent(s.current)
    setDeadline(s.deadline)
    setNow(Date.now())
    if (Date.now() >= s.deadline) {
      submit(s.answers)
    } else {
      setPhase('running')
    }
  }

  const retake = () => {
    sessionStorage.removeItem(storageKey(exam.slug))
    resetState()
    setPhase('instructions')
    window.scrollTo({ top: 0 })
  }

  if (phase === 'instructions') {
    return <InstructionsScreen exam={exam} backHref={backHref} backLabel={backLabel} canResume={saved !== null} onStart={start} onResume={resume} />
  }

  if (phase === 'result' && result) {
    return <ResultView exam={exam} backHref={backHref} result={result} onRetake={retake} />
  }

  const remaining = deadline === null ? exam.durationSeconds : Math.max(0, Math.ceil((deadline - now) / 1000))
  const answeredCount = Object.keys(answers).length
  const unanswered = questions.length - answeredCount
  const isMarked = marked.has(question.id)
  const lowTime = remaining <= 60
  const isLast = current === questions.length - 1

  const select = (optionId: string) => {
    if (locked) return
    setAnswers((a) => ({ ...a, [question.id]: optionId }))
  }
  const clear = () => {
    if (locked) return
    setAnswers((a) => {
      const next = { ...a }
      delete next[question.id]
      return next
    })
  }
  const toggleMark = () => {
    if (locked) return
    setMarked((m) => {
      const next = new Set(m)
      if (next.has(question.id)) next.delete(question.id)
      else next.add(question.id)
      return next
    })
  }

  const palette = (
    <QuestionPalette questions={questions} answers={answers} marked={marked} visited={visited} current={current} onSelect={goTo} />
  )

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 md:px-6">
          <div className="hidden md:block">
            <BrandMark />
          </div>
          <p className="min-w-0 flex-1 truncate text-sm font-semibold md:border-l md:border-border md:pl-4">{exam.title}</p>
          <div
            role="timer"
            aria-label={`Time remaining ${formatClock(remaining)}`}
            className={cn(
              'relative flex items-center overflow-hidden rounded-lg border px-3 py-1.5 font-mono text-lg font-bold tabular-nums transition-colors duration-300',
              lowTime ? 'fa-urgent border-primary bg-primary/15 text-primary' : 'border-gold/40 text-gold',
            )}
          >
            {formatClock(remaining)}
            <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-0.5 bg-current/15">
              <span
                className="block h-full origin-left bg-current transition-transform duration-300 ease-linear"
                style={{ transform: `scaleX(${exam.durationSeconds ? remaining / exam.durationSeconds : 0})` }}
              />
            </span>
          </div>
          <Button variant="outline" size="icon-lg" className="lg:hidden" onClick={() => setPaletteOpen(true)} aria-label="Open question palette">
            <Grid3x3 aria-hidden="true" />
          </Button>
          <Button size="lg" className="hidden px-4 font-semibold sm:inline-flex" onClick={() => setConfirmOpen(true)} disabled={locked}>
            <Send aria-hidden="true" />
            Submit
          </Button>
        </div>
        <div className="h-1 bg-secondary" aria-hidden="true">
          <div className="h-full origin-left bg-success transition-transform duration-500 ease-[var(--ease-out)]" style={{ transform: `scaleX(${answeredCount / questions.length})` }} />
        </div>
      </header>

      <div className="mx-auto grid w-full max-w-7xl flex-1 gap-6 px-4 py-6 md:px-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <main className="flex min-w-0 flex-col gap-6 pb-28 lg:pb-6">
          <div ref={questionTopRef} className="scroll-mt-24" />
          {(phase === 'submitting' || phase === 'error') && (
            <div role="status" className={cn('flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center', phase === 'error' ? 'border-primary bg-primary/10' : 'border-gold/40 bg-gold/10')}>
              {phase === 'submitting' ? (
                <p className="flex items-center gap-2 font-semibold">
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Submitting and scoring your answers...
                </p>
              ) : (
                <>
                  <p className="flex-1 leading-relaxed">{error}</p>
                  <Button onClick={() => submit(answers)}>Retry submission</Button>
                </>
              )}
            </div>
          )}

          <div key={question.id} className={dir === 'next' ? 'fa-q-next' : 'fa-q-prev'}>
            <QuestionView question={question} index={current} total={questions.length} selected={answers[question.id]} disabled={locked} onSelect={select} />
          </div>

          <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-background/95 p-3 backdrop-blur lg:static lg:border-0 lg:bg-transparent lg:p-0">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2">
              <Button variant={isMarked ? 'secondary' : 'outline'} size="lg" onClick={toggleMark} disabled={locked} aria-pressed={isMarked} className={cn(isMarked && 'text-review')}>
                <Bookmark aria-hidden="true" className={cn(isMarked && 'fill-current')} />
                <span className="hidden sm:inline">{isMarked ? 'Marked' : 'Mark for review'}</span>
              </Button>
              <Button variant="ghost" size="lg" onClick={clear} disabled={locked || !(question.id in answers)}>
                <Eraser aria-hidden="true" />
                <span className="hidden sm:inline">Clear</span>
              </Button>
              <div className="ml-auto flex items-center gap-2">
                <Button variant="outline" size="lg" onClick={() => goTo(current - 1)} disabled={current === 0}>
                  <ChevronLeft aria-hidden="true" />
                  <span className="hidden sm:inline">Previous</span>
                </Button>
                {isLast ? (
                  <Button size="lg" className="px-4 font-semibold" onClick={() => setConfirmOpen(true)} disabled={locked}>
                    <Send aria-hidden="true" />
                    Submit
                  </Button>
                ) : (
                  <Button size="lg" className="px-4 font-semibold" onClick={() => goTo(current + 1)}>
                    Save &amp; Next
                    <ChevronRight aria-hidden="true" />
                  </Button>
                )}
              </div>
            </div>
          </div>
        </main>

        <aside className="hidden lg:block" aria-label="Exam progress">
          <div className="sticky top-24 flex flex-col gap-4 rounded-xl border border-border bg-card p-4">
            <div className="flex items-baseline justify-between">
              <h2 className="text-sm font-bold">Questions</h2>
              <p className="text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">{answeredCount}</span> / {questions.length} answered
              </p>
            </div>
            {palette}
          </div>
        </aside>
      </div>

      <Dialog open={paletteOpen} onOpenChange={setPaletteOpen}>
        <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Question palette</DialogTitle>
            <DialogDescription>
              {answeredCount} of {questions.length} answered
            </DialogDescription>
          </DialogHeader>
          {palette}
          <Button size="lg" className="font-semibold sm:hidden" onClick={() => setConfirmOpen(true)} disabled={locked}>
            <Send aria-hidden="true" />
            Submit exam
          </Button>
        </DialogContent>
      </Dialog>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Submit this exam?</DialogTitle>
            <DialogDescription>
              {unanswered > 0
                ? `You have ${unanswered} unanswered question${unanswered === 1 ? '' : 's'}${marked.size ? ` and ${marked.size} marked for review` : ''}. You cannot change answers after submitting.`
                : 'All questions are answered. You cannot change answers after submitting.'}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>
              Keep working
            </Button>
            <Button onClick={() => submit(answers)} className="font-semibold">
              Submit now
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
