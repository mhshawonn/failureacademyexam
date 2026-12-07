import { useEffect, useRef, useState, type DependencyList, type RefObject } from 'react'

/** Shared motion tokens for GSAP timelines (mirror the CSS variables). */
export const MOTION = {
  ease: 'expo.out',
  scrub: 0.6,
  reveal: { y: 24, duration: 0.7 },
} as const

export function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

type GsapApi = {
  gsap: typeof import('gsap').gsap
  ScrollTrigger: typeof import('gsap/ScrollTrigger').ScrollTrigger
}

let gsapPromise: Promise<GsapApi> | null = null

/** GSAP is code-split and only fetched on pages that animate with it. */
export function loadGsap(): Promise<GsapApi> {
  gsapPromise ??= Promise.all([import('gsap'), import('gsap/ScrollTrigger')]).then(([g, st]) => {
    g.gsap.registerPlugin(st.ScrollTrigger)
    return { gsap: g.gsap, ScrollTrigger: st.ScrollTrigger }
  })
  return gsapPromise
}

/**
 * Run a GSAP setup scoped to `scope`, reverted on unmount. Skipped entirely
 * when the user prefers reduced motion, so the static layout stays put.
 */
export function useGsapEffect(scope: RefObject<HTMLElement | null>, setup: (api: GsapApi, el: HTMLElement) => void, deps: DependencyList = []) {
  useEffect(() => {
    const el = scope.current
    if (!el || prefersReducedMotion()) return
    let ctx: ReturnType<GsapApi['gsap']['context']> | undefined
    let dead = false
    loadGsap().then((api) => {
      if (dead) return
      ctx = api.gsap.context(() => setup(api, el), el)
    })
    return () => {
      dead = true
      ctx?.revert()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
}

/* One shared IntersectionObserver for every reveal on the page. */
let revealObserver: IntersectionObserver | null = null
function getRevealObserver() {
  revealObserver ??= new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue
        ;(e.target as HTMLElement).dataset.reveal = 'in'
        revealObserver!.unobserve(e.target)
      }
    },
    { rootMargin: '0px 0px -12% 0px' },
  )
  return revealObserver
}

/**
 * Fade-and-rise when the element scrolls into view. Elements already on
 * screen at mount are left alone (no flash); server HTML is always visible.
 */
export function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  useEffect(() => {
    const el = ref.current
    if (!el || prefersReducedMotion() || !('IntersectionObserver' in window)) return
    if (el.getBoundingClientRect().top < window.innerHeight * 0.92) return
    el.dataset.reveal = 'pending'
    const io = getRevealObserver()
    io.observe(el)
    return () => io.unobserve(el)
  }, [])
  return ref
}

/** True while the element is on screen; used to pause idle animations. */
export function useInView<T extends HTMLElement>(ref: RefObject<T | null>, rootMargin = '0px') {
  const [inView, setInView] = useState(true)
  useEffect(() => {
    const el = ref.current
    if (!el || !('IntersectionObserver' in window)) return
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin })
    io.observe(el)
    return () => io.disconnect()
  }, [ref, rootMargin])
  return inView
}
