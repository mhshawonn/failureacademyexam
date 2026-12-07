import type { CSSProperties } from 'react'
import { ArrowDown, ArrowRight } from 'lucide-react'
import { DreamerScene } from './dreamer-scene'
import { SplitTitle } from './split-title'

export function Hero({ examCount }: { examCount: number }) {
  return (
    <section className="relative isolate overflow-hidden">
      {/* Background: grid floor + one restrained crimson glow + grain */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute left-1/2 top-[-20%] h-[70vh] w-[70vw] -translate-x-1/2 rounded-full bg-primary/12 blur-[120px]" />
        <div className="fa-floor absolute inset-x-[-20%] top-[58%] h-[70vh]" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-background" />
      </div>

      <div className="mx-auto grid min-h-[calc(100svh-4.5rem)] max-w-6xl items-center gap-10 px-4 pb-16 pt-10 md:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:gap-6 lg:pb-24">
        <div className="flex flex-col gap-7">
          <p className="fa-rise flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.28em] text-gold">
            <span className="h-px w-8 bg-gold/60" aria-hidden="true" />
            Practice like it is the real hall
          </p>
          <SplitTitle
            className="text-[2.9rem] font-extrabold leading-[0.98] tracking-[-0.035em] sm:text-6xl lg:text-[5.4rem]"
            lines={[{ text: 'Sit the exam.' }, { text: 'Fail here,', className: 'text-primary' }, { text: 'not there.' }]}
          />
          <p className="fa-rise max-w-xl text-base leading-relaxed text-muted-foreground text-pretty md:text-lg" style={{ '--delay': '650ms' } as CSSProperties}>
            Timed MCQ tests for BUP and Varsity admission, SSC and HSC. Real negative marking, a live question palette, and a full answer review
            the moment you submit.
          </p>
          <div className="fa-rise flex flex-wrap items-center gap-3" style={{ '--delay': '800ms' } as CSSProperties}>
            <a
              href="#exams"
              className="group inline-flex h-12 items-center gap-2 rounded-xl bg-primary px-6 text-base font-semibold text-primary-foreground shadow-lg shadow-primary/25 transition-[transform,background-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:bg-primary/90 hover:shadow-xl hover:shadow-primary/30 active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Browse {examCount} exam{examCount === 1 ? '' : 's'}
              <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
            </a>
            <a
              href="#how-it-works"
              className="inline-flex h-12 items-center gap-2 rounded-xl border border-border px-5 text-base font-medium text-foreground transition-colors hover:border-foreground/25 hover:bg-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              How it works
            </a>
          </div>
        </div>

        <DreamerScene className="max-lg:max-w-[400px]" />
      </div>

      <a
        href="#exams"
        aria-label="Scroll to exams"
        className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 items-center gap-2 text-xs uppercase tracking-[0.24em] text-muted-foreground transition-colors hover:text-foreground lg:flex"
      >
        <ArrowDown className="size-4 animate-bounce" aria-hidden="true" />
        Scroll
      </a>
    </section>
  )
}
