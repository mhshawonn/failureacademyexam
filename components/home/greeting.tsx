'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'

const KEY = 'fa-greeted'

type Phase = 'hidden' | 'closed' | 'open' | 'leaving'

/**
 * First-visit greeting card (once per browser session). Pure CSS 3D: the
 * cover swings open on its spine to reveal the student, whose arm waves via a
 * CSS rotation of a separate image layer. Never blocks: Skip, Esc, a click
 * outside or "Let's Begin" all close it, and it waits until the page is loaded.
 */
export function Greeting() {
  const [phase, setPhase] = useState<Phase>('hidden')
  const beginRef = useRef<HTMLButtonElement>(null)
  const returnFocus = useRef<Element | null>(null)

  useEffect(() => {
    try {
      if (sessionStorage.getItem(KEY)) return
    } catch {
      return // Storage blocked: skip the greeting rather than repeat it every load.
    }
    let t1: ReturnType<typeof setTimeout>
    let t2: ReturnType<typeof setTimeout>
    const show = () => {
      t1 = setTimeout(() => {
        returnFocus.current = document.activeElement
        setPhase('closed')
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        t2 = setTimeout(() => setPhase((p) => (p === 'closed' ? 'open' : p)), reduced ? 0 : 450)
      }, 600)
    }
    if (document.readyState === 'complete') show()
    else window.addEventListener('load', show, { once: true })
    return () => {
      window.removeEventListener('load', show)
      clearTimeout(t1)
      clearTimeout(t2)
    }
  }, [])

  const close = useCallback(() => {
    try {
      sessionStorage.setItem(KEY, '1')
    } catch {}
    setPhase('leaving')
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    setTimeout(() => {
      setPhase('hidden')
      if (returnFocus.current instanceof HTMLElement) returnFocus.current.focus({ preventScroll: true })
    }, reduced ? 0 : 260)
  }, [])

  useEffect(() => {
    if (phase === 'hidden') return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [phase, close])

  useEffect(() => {
    if (phase === 'open') beginRef.current?.focus({ preventScroll: true })
  }, [phase])

  if (phase === 'hidden') return null

  return (
    <div className="fa-greet fixed inset-0 z-[70] grid place-items-center p-4" data-phase={phase}>
      <button type="button" aria-label="Close greeting" tabIndex={-1} onClick={close} className="fa-greet-backdrop absolute inset-0 cursor-default bg-black/70 backdrop-blur-[3px]" />
      <div role="dialog" aria-modal="true" aria-labelledby="fa-greet-title" aria-describedby="fa-greet-desc" className="fa-greet-stage relative">
        <div className="fa-greet-card relative h-[468px] w-[min(340px,88vw)]">
          {/* Inside of the card */}
          <div className="absolute inset-0 flex flex-col items-center overflow-hidden rounded-2xl border border-white/8 bg-[#141414] px-6 pb-6 pt-4 text-center shadow-[0_40px_80px_-20px_rgba(0,0,0,0.8)]">
            <div aria-hidden="true" className="absolute inset-x-0 top-0 h-56 bg-[radial-gradient(60%_70%_at_50%_45%,rgba(198,0,36,0.28),transparent_70%)]" />
            <div className="fa-greet-kid relative h-[218px] w-[163px]">
              <img src="/img/home/greet-body.webp" alt="" width={560} height={749} className="absolute inset-0 size-full" />
              <img src="/img/home/greet-arm.webp" alt="" width={560} height={749} className="fa-greet-arm absolute inset-0 size-full" />
            </div>
            <h2 id="fa-greet-title" className="fa-greet-line relative mt-3 text-2xl font-extrabold tracking-tight text-[#F5F5F5]" style={{ '--d': '0ms' } as React.CSSProperties}>
              Hey, Future Achiever!
            </h2>
            <div id="fa-greet-desc" className="relative mt-2 flex flex-col gap-1">
              <p className="fa-greet-line text-sm font-semibold text-[#F5F5F5]" style={{ '--d': '90ms' } as React.CSSProperties}>
                Welcome to Failure Academy.
              </p>
              <p className="fa-greet-line text-sm leading-relaxed text-[#999999]" style={{ '--d': '160ms' } as React.CSSProperties}>
                A place where you fail, learn, improve and rise again.
              </p>
            </div>
            <button
              ref={beginRef}
              type="button"
              onClick={close}
              data-cursor="hover"
              className="fa-greet-line fa-cta relative mt-auto inline-flex h-11 w-full items-center justify-center rounded-xl bg-[#C60024] text-sm font-semibold text-white transition-[background-color,transform] duration-200 hover:bg-[#A9001F] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              style={{ '--d': '240ms' } as React.CSSProperties}
            >
              Let&rsquo;s Begin
            </button>
          </div>

          {/* Front cover, hinged on the left edge */}
          <div aria-hidden="true" className="fa-greet-cover absolute inset-0">
            <div className="fa-greet-face absolute inset-0 flex flex-col items-center justify-center gap-4 overflow-hidden rounded-2xl border border-white/10 bg-[#111111]">
              <div className="absolute inset-0 bg-[radial-gradient(80%_60%_at_50%_40%,rgba(198,0,36,0.35),transparent_70%)]" />
              <img src="/logo.png" alt="" width={160} height={160} className="relative size-20 rounded-full ring-1 ring-white/15" />
              <p className="relative text-[10px] font-semibold uppercase tracking-[0.4em] text-[#999999]">Failure Academy</p>
              <p className="relative text-lg font-bold text-[#F5F5F5]">A card for you</p>
              <span className="absolute inset-y-6 left-0 w-px bg-white/10" />
            </div>
            <div className="fa-greet-back absolute inset-0 rounded-2xl border border-white/8 bg-[#171717]">
              <div className="absolute inset-0 rounded-2xl bg-[repeating-linear-gradient(135deg,transparent_0_14px,rgba(255,255,255,0.025)_14px_15px)]" />
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={close}
          className="absolute -top-12 right-0 inline-flex h-9 items-center gap-1.5 rounded-full border border-white/15 bg-black/40 px-3.5 text-sm font-medium text-[#F5F5F5] transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          Skip
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}
