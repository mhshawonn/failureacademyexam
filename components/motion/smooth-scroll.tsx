'use client'

import { useEffect, type ReactNode } from 'react'
import { loadGsap, prefersReducedMotion } from '@/lib/motion'

/**
 * Lenis smooth scrolling driven by GSAP's ticker, so ScrollTrigger scrubs and
 * the scroll position share one clock. Both libraries load lazily after
 * hydration; touch scrolling stays native. Home page only.
 */
export function SmoothScroll({ children }: { children: ReactNode }) {
  useEffect(() => {
    if (prefersReducedMotion()) return
    let cleanup: (() => void) | undefined
    let dead = false
    Promise.all([loadGsap(), import('lenis')]).then(([{ gsap, ScrollTrigger }, { default: Lenis }]) => {
      if (dead) return
      const lenis = new Lenis({ lerp: 0.12, smoothWheel: true, anchors: { offset: -72 } })
      lenis.on('scroll', ScrollTrigger.update)
      const raf = (time: number) => lenis.raf(time * 1000)
      gsap.ticker.add(raf)
      gsap.ticker.lagSmoothing(0)
      cleanup = () => {
        gsap.ticker.remove(raf)
        lenis.destroy()
      }
    })
    return () => {
      dead = true
      cleanup?.()
    }
  }, [])

  return <>{children}</>
}
