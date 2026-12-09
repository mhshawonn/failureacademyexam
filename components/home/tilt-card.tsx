'use client'

import { useEffect, useRef, type ReactNode } from 'react'

/**
 * Perspective tilt driven by CSS variables (--rx, --ry, --mx, --my). One rAF
 * per pointer move, only on fine pointers, and nothing under reduced motion.
 */
export function TiltCard({ children, className = '', max = 9 }: { children: ReactNode; className?: string; max?: number }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let raf = 0
    let px = 0.5
    let py = 0.5
    const apply = () => {
      raf = 0
      el.style.setProperty('--ry', `${(px - 0.5) * 2 * max}deg`)
      el.style.setProperty('--rx', `${(0.5 - py) * 2 * max}deg`)
      el.style.setProperty('--mx', `${px * 100}%`)
      el.style.setProperty('--my', `${py * 100}%`)
    }
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      px = (e.clientX - r.left) / r.width
      py = (e.clientY - r.top) / r.height
      el.dataset.active = 'true'
      if (!raf) raf = requestAnimationFrame(apply)
    }
    const onLeave = () => {
      cancelAnimationFrame(raf)
      raf = 0
      el.dataset.active = 'false'
      el.style.setProperty('--rx', '0deg')
      el.style.setProperty('--ry', '0deg')
    }
    el.addEventListener('pointermove', onMove, { passive: true })
    el.addEventListener('pointerleave', onLeave)
    return () => {
      cancelAnimationFrame(raf)
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerleave', onLeave)
    }
  }, [max])

  return (
    <div ref={ref} data-tilt="" className={`fa-tilt ${className}`}>
      <div className="fa-tilt-inner">{children}</div>
    </div>
  )
}
