import { ArrowRight } from 'lucide-react'
import { BrandMark } from './site-header'
import { Reveal } from '@/components/motion/reveal'

export function ClosingCta() {
  return (
    <section aria-labelledby="cta-heading" className="relative isolate overflow-hidden border-t border-border">
      <div aria-hidden="true" className="absolute left-1/2 top-full -z-10 h-[60vh] w-[80vw] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/10 blur-[110px]" />
      <Reveal className="mx-auto flex max-w-4xl flex-col items-center gap-7 px-4 py-28 text-center md:py-36">
        <h2 id="cta-heading" className="text-5xl font-extrabold tracking-[-0.035em] text-balance md:text-7xl">
          The hall is waiting.
        </h2>
        <p className="max-w-lg text-lg leading-relaxed text-muted-foreground text-pretty">Sit one paper today. Find the gaps while they still cost nothing.</p>
        <a
          href="#exams"
          className="group inline-flex h-12 items-center gap-2 rounded-xl bg-primary px-6 text-base font-semibold text-primary-foreground shadow-lg shadow-primary/25 transition-[transform,background-color] duration-200 hover:-translate-y-0.5 hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Start practising
          <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
        </a>
      </Reveal>
    </section>
  )
}

export function SiteFooter() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-12 md:flex-row md:items-start md:justify-between md:px-6">
        <div className="flex max-w-xs flex-col gap-3">
          <BrandMark />
          <p className="text-sm leading-relaxed text-muted-foreground">Timed practice exams for BUP and Varsity admission, SSC and HSC candidates.</p>
        </div>
        <nav aria-label="Footer" className="flex gap-12 text-sm">
          <ul className="flex flex-col gap-2">
            <li className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Practice</li>
            <li><a href="/#exams" className="hover:text-gold">Exam sections</a></li>
            <li><a href="/#how-it-works" className="hover:text-gold">How it works</a></li>
            <li><a href="/login" className="hover:text-gold">Log in</a></li>
          </ul>
          <ul className="flex flex-col gap-2">
            <li className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Promise</li>
            <li className="text-muted-foreground">Real exam timing</li>
            <li className="text-muted-foreground">Instant answer review</li>
          </ul>
        </nav>
      </div>
      <p className="mx-auto max-w-6xl border-t border-border px-4 py-5 text-xs text-muted-foreground md:px-6">
        © {new Date().getFullYear()} Failure Academy. Fail here, not there.
      </p>
    </footer>
  )
}
