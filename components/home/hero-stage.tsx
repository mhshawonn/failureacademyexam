'use client'

import { useEffect, useRef, useState } from 'react'
import { preload } from 'react-dom'

const HERO_SIZES = '(min-width: 1024px) 540px, (min-width: 640px) 480px, 92vw'
const variants = (ext: string) => [640, 800, 1200].map((w) => `/img/home/hero-study-${w}.${ext} ${w}w`).join(', ')
const HERO_AVIF = variants('avif')
const HERO_WEBP = variants('webp')

/**
 * Hero study scene.
 *
 * The static render (AVIF/WebP, ~17–33 KB) is the LCP element and is all that
 * phones, tablets, low-end devices, reduced-motion users and browsers without
 * WebGL ever get. On a capable desktop, the live three.js scene (same model,
 * same camera) is fetched on the first real interaction, renders into one
 * canvas at ≤30 fps, and stops while off-screen or in a hidden tab.
 */
export function HeroStage({ className = '' }: { className?: string }) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [live, setLive] = useState(false)
  // Hint the LCP image from <head> so it is fetched in parallel with the CSS and JS.
  preload('/img/home/hero-study-640.avif', { as: 'image', type: 'image/avif', imageSrcSet: HERO_AVIF, imageSizes: HERO_SIZES, fetchPriority: 'high' })

  useEffect(() => {
    const wrap = wrapRef.current
    const canvas = canvasRef.current
    if (!wrap || !canvas || !canRunLiveScene()) return

    let disposed = false
    let teardown = () => {}

    const start = async () => {
      removeTriggers()
      if (disposed || !hasWebGL()) return
      const three = await import('./three/study-scene')
      if (disposed) return

      let renderer: ReturnType<typeof three.createRenderer>
      try {
        renderer = three.createRenderer(canvas, { antialias: true, pixelRatio: Math.min(window.devicePixelRatio, 1.5), shadows: true })
      } catch {
        return // Context creation failed: keep the still.
      }
      const rect = wrap.getBoundingClientRect()
      const scene = three.createStudyScene(rect.width / rect.height)
      renderer.setSize(rect.width, rect.height, false)

      let raf = 0
      let last = 0
      let visible = true
      let shown = false
      const t0 = performance.now() - 1300 // start on the same pose as the still
      const frame = (now: number) => {
        raf = requestAnimationFrame(frame)
        if (now - last < 33) return // ~30 fps is plenty for idle motion
        last = now
        scene.update((now - t0) / 1000)
        renderer.render(scene.scene, scene.camera)
        if (!shown) {
          shown = true
          setLive(true)
        }
      }
      const play = () => {
        if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame)
      }
      const pause = () => {
        cancelAnimationFrame(raf)
        raf = 0
      }

      const io = new IntersectionObserver(([e]) => {
        visible = e.isIntersecting
        if (visible) play()
        else pause()
      })
      io.observe(wrap)
      const onVisibility = () => (document.hidden ? pause() : play())
      document.addEventListener('visibilitychange', onVisibility)

      const onPointer = (e: PointerEvent) => scene.setPointer((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1)
      window.addEventListener('pointermove', onPointer, { passive: true })
      const onScroll = () => scene.setScroll(Math.min(1, window.scrollY / window.innerHeight))
      window.addEventListener('scroll', onScroll, { passive: true })

      const ro = new ResizeObserver(([e]) => {
        const { width, height } = e.contentRect
        if (!width || !height) return
        renderer.setSize(width, height, false)
        scene.camera.aspect = width / height
        scene.camera.updateProjectionMatrix()
      })
      ro.observe(wrap)

      const onLost = (e: Event) => {
        e.preventDefault()
        pause()
        setLive(false)
      }
      canvas.addEventListener('webglcontextlost', onLost)

      play()
      teardown = () => {
        pause()
        io.disconnect()
        ro.disconnect()
        document.removeEventListener('visibilitychange', onVisibility)
        window.removeEventListener('pointermove', onPointer)
        window.removeEventListener('scroll', onScroll)
        canvas.removeEventListener('webglcontextlost', onLost)
        scene.dispose()
        renderer.dispose()
      }
    }

    // Demand-based: nothing 3D is downloaded until the visitor actually interacts.
    const triggers = ['pointermove', 'wheel', 'keydown', 'scroll'] as const
    const onFirst = () => void start()
    const removeTriggers = () => triggers.forEach((t) => window.removeEventListener(t, onFirst))
    triggers.forEach((t) => window.addEventListener(t, onFirst, { once: true, passive: true }))

    return () => {
      disposed = true
      removeTriggers()
      teardown()
    }
  }, [])

  return (
    <div ref={wrapRef} className={`fa-hero-stage relative aspect-[1200/1380] w-full ${className}`}>
      {/* Cinematic crimson glow behind the scene (CSS, not WebGL). */}
      <div aria-hidden="true" className="fa-hero-glow pointer-events-none absolute inset-[-10%_-15%_0]" />
      <picture>
        <source type="image/avif" srcSet={HERO_AVIF} sizes={HERO_SIZES} />
        <img
          src="/img/home/hero-study-640.webp"
          srcSet={HERO_WEBP}
          sizes={HERO_SIZES}
          width={1200}
          height={1380}
          alt="A student writing at a desk under a lamp, headphones on, books stacked beside the notebook"
          fetchPriority="high"
          className={`absolute inset-0 size-full object-contain transition-opacity duration-700 ${live ? 'opacity-0' : 'opacity-100'}`}
        />
      </picture>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={`absolute inset-0 size-full transition-opacity duration-700 ${live ? 'opacity-100' : 'opacity-0'}`}
      />
    </div>
  )
}

function canRunLiveScene() {
  const mq = (q: string) => window.matchMedia(q).matches
  if (!mq('(min-width: 1024px)') || !mq('(hover: hover) and (pointer: fine)')) return false
  if (mq('(prefers-reduced-motion: reduce)')) return false
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } }
  if (nav.connection?.saveData) return false
  if ((nav.deviceMemory ?? 8) < 4 || (nav.hardwareConcurrency ?? 8) < 4) return false
  return true
}

/** Real GPU only: software rasterisers report a major performance caveat. */
function hasWebGL() {
  try {
    const c = document.createElement('canvas')
    const gl = c.getContext('webgl2', { failIfMajorPerformanceCaveat: true }) ?? c.getContext('webgl', { failIfMajorPerformanceCaveat: true })
    ;(gl as WebGLRenderingContext | null)?.getExtension('WEBGL_lose_context')?.loseContext()
    return !!gl
  } catch {
    return false
  }
}
