import { ClipboardCheck, ListChecks, Timer } from 'lucide-react'
import { Reveal } from '@/components/motion/reveal'

const STEPS = [
  { icon: ListChecks, title: 'Pick a paper', body: 'Log in with your section account and choose a chapter test or a full model test.' },
  { icon: Timer, title: 'Sit it under the clock', body: 'A real countdown, negative marking and a question palette, exactly like the hall.' },
  { icon: ClipboardCheck, title: 'Review every answer', body: 'Your score, accuracy and the reasoning behind each correct option, the moment you submit.' },
]

export function HowItWorks() {
  return (
    <section id="how-it-works" aria-labelledby="how-heading" className="scroll-mt-20 border-t border-border">
      <div className="mx-auto flex max-w-6xl flex-col gap-12 px-4 py-24 md:px-6 md:py-32">
        <Reveal className="flex max-w-2xl flex-col gap-4">
          <p className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.28em] text-muted-foreground"><span className="h-px w-8 bg-primary" aria-hidden="true" />How it works</p>
          <h2 id="how-heading" className="text-4xl font-extrabold tracking-[-0.03em] text-balance md:text-5xl">
            Three steps. No excuses.
          </h2>
        </Reveal>
        <ol className="grid gap-px overflow-hidden rounded-2xl border border-border bg-border md:grid-cols-3">
          {STEPS.map((s, i) => (
            <Reveal as="li" key={s.title} delay={i * 110} className="group relative flex flex-col gap-6 bg-background p-7 transition-colors duration-300 hover:bg-card md:p-8">
              <div className="flex items-center justify-between">
                <span className="font-mono text-sm text-muted-foreground">0{i + 1}</span>
                <s.icon className="size-6 text-primary transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:scale-110" aria-hidden="true" />
              </div>
              <div className="flex flex-col gap-2">
                <h3 className="text-xl font-bold">{s.title}</h3>
                <p className="leading-relaxed text-muted-foreground text-pretty">{s.body}</p>
              </div>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  )
}
