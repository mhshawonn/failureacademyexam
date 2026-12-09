'use client'

import { useEffect, useRef } from 'react'

const INTERACTIVE = 'a, button, [role="button"], summary, label, [data-cursor="hover"], [data-tilt]'
const NATIVE = 'input, textarea, select, [contenteditable=""], [contenteditable="true"], .katex'

/**
 * Crimson fountain-pen cursor for desktop (fine pointer + hover) on the home
 * page. The nib is the hotspot. It trails the pointer with light inertia,
 * leans into the direction of travel, lifts over buttons and cards, and drops
 * an ink ripple on click. Over form fields it steps aside for the native
 * cursor, and it never intercepts events, so text selection works as normal.
 */
export function PenCursor() {
  const penRef = useRef<HTMLDivElement>(null)
  const inkRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const pen = penRef.current
    const ink = inkRef.current
    if (!pen || !ink) return
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)')
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (!fine.matches) return

    const root = document.documentElement
    root.classList.add('fa-pen-on')

    let x = -100
    let y = -100
    let tx = x
    let ty = y
    let tilt = 0
    let raf = 0
    let seen = false

    const render = () => {
      const k = reduced.matches ? 1 : 0.32
      const dx = tx - x
      x += dx * k
      y += (ty - y) * k
      // Lean with horizontal velocity, clamped, easing back to rest.
      const target = reduced.matches ? 0 : Math.max(-22, Math.min(22, dx * 0.9))
      tilt += (target - tilt) * 0.18
      pen.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${tilt}deg)`
      if (Math.abs(tx - x) + Math.abs(ty - y) + Math.abs(target - tilt) > 0.1) raf = requestAnimationFrame(render)
      else raf = 0
    }
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(render)
    }

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      tx = e.clientX
      ty = e.clientY
      if (!seen) {
        seen = true
        x = tx
        y = ty
        pen.dataset.visible = 'true'
      }
      kick()
    }
    const onOver = (e: PointerEvent) => {
      const t = e.target as Element | null
      if (!t?.closest) return
      const native = !!t.closest(NATIVE)
      pen.dataset.state = native ? 'native' : t.closest(INTERACTIVE) ? 'hover' : 'idle'
      root.classList.toggle('fa-pen-native', native)
    }
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || pen.dataset.state === 'native') return
      pen.dataset.press = 'true'
      if (reduced.matches) return
      const drop = document.createElement('span')
      drop.className = 'fa-ink-drop'
      drop.style.left = `${e.clientX}px`
      drop.style.top = `${e.clientY}px`
      drop.addEventListener('animationend', () => drop.remove(), { once: true })
      ink.appendChild(drop)
    }
    const onUp = () => delete pen.dataset.press
    const onLeave = () => (pen.dataset.visible = 'false')
    const onEnter = () => seen && (pen.dataset.visible = 'true')

    window.addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('pointerover', onOver, { passive: true })
    window.addEventListener('pointerdown', onDown, { passive: true })
    window.addEventListener('pointerup', onUp, { passive: true })
    document.documentElement.addEventListener('mouseleave', onLeave)
    document.documentElement.addEventListener('mouseenter', onEnter)
    return () => {
      cancelAnimationFrame(raf)
      root.classList.remove('fa-pen-on', 'fa-pen-native')
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerover', onOver)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointerup', onUp)
      document.documentElement.removeEventListener('mouseleave', onLeave)
      document.documentElement.removeEventListener('mouseenter', onEnter)
    }
  }, [])

  return (
    <div aria-hidden="true" className="fa-pen-layer">
      <div ref={inkRef} />
      <div ref={penRef} className="fa-pen" data-visible="false" data-state="idle">
        {/* Nib tip sits at (0,0) of this box: the SVG is offset so the tip is the hotspot. */}
        <svg viewBox="0 0 40 80" width="22" height="44" className="fa-pen-svg">
          <defs>
            <linearGradient id="fa-pen-barrel" x1="0" x2="1">
              <stop offset="0" stopColor="#7a0016" />
              <stop offset="0.45" stopColor="#C60024" />
              <stop offset="0.7" stopColor="#e2334f" />
              <stop offset="1" stopColor="#A9001F" />
            </linearGradient>
            <linearGradient id="fa-pen-nib" x1="0" x2="1">
              <stop offset="0" stopColor="#9a9a9a" />
              <stop offset="0.5" stopColor="#f2f2f2" />
              <stop offset="1" stopColor="#8a8a8a" />
            </linearGradient>
          </defs>
          {/* Nib (tip at 20,0) */}
          <path d="M20 0 L27 16 Q27 21 24 22 L16 22 Q13 21 13 16 Z" fill="url(#fa-pen-nib)" />
          <path d="M20 4 L20 15" stroke="#3a3a3a" strokeWidth="1" />
          <circle cx="20" cy="16" r="1.4" fill="#3a3a3a" />
          {/* Grip and barrel */}
          <rect x="13" y="21" width="14" height="9" rx="2" fill="#141414" />
          <rect x="12" y="30" width="16" height="44" rx="5" fill="url(#fa-pen-barrel)" />
          <rect x="12" y="38" width="16" height="2" fill="#f5f5f5" opacity="0.55" />
          <rect x="25" y="42" width="2" height="22" rx="1" fill="#2a2a2a" />
        </svg>
      </div>
    </div>
  )
}
