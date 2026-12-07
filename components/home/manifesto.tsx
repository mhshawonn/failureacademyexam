'use client'

import { useRef } from 'react'
import { useGsapEffect } from '@/lib/motion'

const LINE = 'Every mistake you make here is one you will not make in the exam hall.'
const ACCENT = new Set(['here', 'not'])

/** Words brighten one by one as the statement scrolls through the viewport. */
export function Manifesto() {
  const root = useRef<HTMLElement>(null)

  useGsapEffect(root, ({ gsap }, el) => {
    gsap.fromTo(
      el.querySelectorAll('[data-word]'),
      { opacity: 0.14 },
      { opacity: 1, stagger: 0.08, ease: 'none', scrollTrigger: { trigger: el, start: 'top 78%', end: 'bottom 45%', scrub: 0.6 } },
    )
  })

  return (
    <section ref={root} aria-label="Our belief" className="mx-auto max-w-5xl px-4 py-28 md:px-6 md:py-40">
      <p className="text-[2rem] font-extrabold leading-[1.08] tracking-[-0.03em] text-balance sm:text-5xl md:text-6xl">
        {LINE.split(' ').map((w, i) => (
          <span key={i} data-word className={ACCENT.has(w) ? 'text-primary' : undefined}>
            {w}{' '}
          </span>
        ))}
      </p>
    </section>
  )
}
