'use client'

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ChevronLeft, ChevronRight, Loader2, Maximize, Minimize, MoveHorizontal, RotateCw, ZoomIn, ZoomOut } from 'lucide-react'
import type { PDFDocumentProxy, PDFPageProxy, RenderTask } from 'pdfjs-dist'
import { cn } from '@/lib/utils'

/**
 * Question paper viewer (pdf.js). View only: there is no download button and
 * nothing to submit. The file is fetched through a short-lived signed URL that
 * the server issues only to the paper's own section.
 */

const MIN_SCALE = 0.4
const MAX_SCALE = 4
const STEP = 1.2
/** Keep canvases under ~16 MP: past that, iOS Safari silently refuses to draw. */
const MAX_CANVAS_PIXELS = 16_000_000

type Status = { kind: 'loading' } | { kind: 'ready' } | { kind: 'error'; message: string; signIn?: boolean }

interface PageInfo {
  page: PDFPageProxy
  /** Size at scale 1, in CSS px. */
  width: number
  height: number
}

export function PdfViewer({ slug, title }: { slug: string; title: string }) {
  const frameRef = useRef<HTMLDivElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const pageRefs = useRef<(HTMLDivElement | null)[]>([])
  const docRef = useRef<PDFDocumentProxy | null>(null)
  const anchorRef = useRef<{ index: number; ratio: number } | null>(null)

  const [status, setStatus] = useState<Status>({ kind: 'loading' })
  const [pages, setPages] = useState<PageInfo[]>([])
  const [scale, setScale] = useState(1)
  const [fit, setFit] = useState(true)
  const [current, setCurrent] = useState(1)
  const [pageInput, setPageInput] = useState('1')
  const [fullscreen, setFullscreen] = useState(false)
  /** CSS fallback (iPhone Safari has no element fullscreen). */
  const [pseudoFull, setPseudoFull] = useState(false)
  const [attempt, setAttempt] = useState(0)

  // ── Load ────────────────────────────────────────────────────────────────
  useEffect(() => {
    let cancelled = false
    setStatus({ kind: 'loading' })
    setPages([])
    ;(async () => {
      try {
        const res = await fetch(`/paper/${encodeURIComponent(slug)}/file`, { credentials: 'same-origin', cache: 'no-store' })
        if (res.status === 401 || (res.redirected && new URL(res.url).pathname === '/login')) throw Object.assign(new Error('Your session has ended. Sign in again to view this paper.'), { signIn: true })
        if (!res.ok) throw new Error(res.status === 404 ? 'This question paper is not available.' : 'The question paper could not be loaded.')
        const { url } = (await res.json()) as { url: string }

        // Fetch the bytes once: the signed URL expires quickly, so pdf.js must not range-request it later.
        const file = await fetch(url, { cache: 'no-store' })
        if (!file.ok) throw new Error('The question paper could not be downloaded.')
        const data = new Uint8Array(await file.arrayBuffer())

        const pdfjs = await import('pdfjs-dist')
        pdfjs.GlobalWorkerOptions.workerSrc = '/pdfjs/pdf.worker.min.mjs'
        const doc = await pdfjs.getDocument({
          data,
          cMapUrl: '/pdfjs/cmaps/',
          cMapPacked: true,
          standardFontDataUrl: '/pdfjs/standard_fonts/',
          wasmUrl: '/pdfjs/wasm/',
        }).promise
        if (cancelled) return void doc.destroy()
        docRef.current = doc

        const info: PageInfo[] = []
        for (let i = 1; i <= doc.numPages; i++) {
          const page = await doc.getPage(i)
          const vp = page.getViewport({ scale: 1 })
          info.push({ page, width: vp.width, height: vp.height })
        }
        if (cancelled) return
        setPages(info)
        setStatus({ kind: 'ready' })
      } catch (err) {
        if (cancelled) return
        const e = err as Error & { signIn?: boolean }
        setStatus({ kind: 'error', message: e.message || 'The question paper could not be loaded.', signIn: e.signIn })
      }
    })()
    return () => {
      cancelled = true
      docRef.current?.destroy()
      docRef.current = null
    }
  }, [slug, attempt])

  // ── Fit to width ────────────────────────────────────────────────────────
  const fitWidth = useCallback(() => {
    const el = scrollRef.current
    if (!el || pages.length === 0) return
    const widest = Math.max(...pages.map((p) => p.width))
    const pad = el.clientWidth < 640 ? 16 : 48
    return Math.min(MAX_SCALE, Math.max(MIN_SCALE, (el.clientWidth - pad) / widest))
  }, [pages])

  useEffect(() => {
    if (!fit || pages.length === 0) return
    const apply = () => {
      const s = fitWidth()
      if (s) setScale((prev) => (Math.abs(prev - s) > 0.005 ? s : prev))
    }
    apply()
    const ro = new ResizeObserver(apply)
    if (scrollRef.current) ro.observe(scrollRef.current)
    return () => ro.disconnect()
  }, [fit, fitWidth, pages.length, fullscreen, pseudoFull])

  // ── Zoom keeps the reading position ─────────────────────────────────────
  const rememberAnchor = () => {
    const el = scrollRef.current
    const idx = current - 1
    const node = pageRefs.current[idx]
    if (!el || !node) return
    anchorRef.current = { index: idx, ratio: (el.scrollTop - node.offsetTop) / node.offsetHeight }
  }

  useLayoutEffect(() => {
    const a = anchorRef.current
    const el = scrollRef.current
    const node = a ? pageRefs.current[a.index] : null
    if (!a || !el || !node) return
    el.scrollTop = node.offsetTop + a.ratio * node.offsetHeight
    anchorRef.current = null
  }, [scale])

  const zoomTo = (next: number) => {
    rememberAnchor()
    setFit(false)
    setScale(Math.min(MAX_SCALE, Math.max(MIN_SCALE, Math.round(next * 100) / 100)))
  }
  const zoomIn = () => zoomTo(scale * STEP)
  const zoomOut = () => zoomTo(scale / STEP)
  const toFit = () => {
    rememberAnchor()
    setFit(true)
  }

  // ── Current page from scroll position ───────────────────────────────────
  const onScroll = () => {
    const el = scrollRef.current
    if (!el) return
    const probe = el.scrollTop + el.clientHeight * 0.35
    let n = 1
    pageRefs.current.forEach((node, i) => {
      if (node && node.offsetTop <= probe) n = i + 1
    })
    if (n !== current) {
      setCurrent(n)
      setPageInput(String(n))
    }
  }

  const goTo = (n: number) => {
    const target = Math.min(pages.length, Math.max(1, Math.round(n)))
    const node = pageRefs.current[target - 1]
    const el = scrollRef.current
    if (node && el) el.scrollTo({ top: node.offsetTop - 8, behavior: 'smooth' })
    setCurrent(target)
    setPageInput(String(target))
  }

  // ── Full screen ─────────────────────────────────────────────────────────
  useEffect(() => {
    const sync = () => setFullscreen(document.fullscreenElement === frameRef.current)
    document.addEventListener('fullscreenchange', sync)
    return () => document.removeEventListener('fullscreenchange', sync)
  }, [])

  useEffect(() => {
    if (!pseudoFull) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setPseudoFull(false)
    window.addEventListener('keydown', esc)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', esc)
    }
  }, [pseudoFull])

  const toggleFullscreen = async () => {
    rememberAnchor()
    if (fullscreen) return void (await document.exitFullscreen().catch(() => {}))
    if (pseudoFull) return setPseudoFull(false)
    const el = frameRef.current
    if (el?.requestFullscreen && document.fullscreenEnabled) {
      try {
        await el.requestFullscreen({ navigationUI: 'hide' })
        return
      } catch {
        /* fall through to the CSS fallback */
      }
    }
    setPseudoFull(true)
  }
  const isFull = fullscreen || pseudoFull

  // ── Keyboard ────────────────────────────────────────────────────────────
  const onKeyDown = (e: React.KeyboardEvent) => {
    if ((e.target as HTMLElement).tagName === 'INPUT') return
    if (e.key === '+' || e.key === '=') zoomIn()
    else if (e.key === '-') zoomOut()
    else if (e.key === '0') toFit()
    else if (e.key === 'PageDown' || (e.key === 'ArrowRight' && !e.shiftKey)) goTo(current + 1)
    else if (e.key === 'PageUp' || (e.key === 'ArrowLeft' && !e.shiftKey)) goTo(current - 1)
    else if (e.key === 'f') void toggleFullscreen()
    else return
    e.preventDefault()
  }

  const total = pages.length
  const btn =
    'grid size-10 shrink-0 place-items-center rounded-lg text-[#d4d4d4] transition-colors hover:bg-white/8 hover:text-white disabled:pointer-events-none disabled:opacity-35 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring [&_svg]:size-[18px]'

  return (
    <div
      ref={frameRef}
      role="region"
      aria-label={`Question paper: ${title}`}
      onKeyDown={onKeyDown}
      className={cn(
        'flex flex-col overflow-hidden border border-[#292929] bg-[#0b0b0b]',
        isFull ? 'h-dvh w-full' : 'h-[min(82dvh,1100px)] min-h-[440px] rounded-2xl',
        pseudoFull && 'fixed inset-0 z-[100] rounded-none border-0',
      )}
    >
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-1 border-b border-[#292929] bg-[#111111]/95 px-1.5 py-1.5 backdrop-blur sm:px-3" role="toolbar" aria-label="Viewer controls">
        <div className="flex items-center gap-0.5">
          <button type="button" className={btn} onClick={() => goTo(current - 1)} disabled={status.kind !== 'ready' || current <= 1} aria-label="Previous page">
            <ChevronLeft aria-hidden="true" />
          </button>
          <form
            className="flex items-center gap-1.5 px-1 text-sm tabular-nums text-muted-foreground"
            onSubmit={(e) => {
              e.preventDefault()
              const n = Number(pageInput)
              if (Number.isFinite(n)) goTo(n)
              else setPageInput(String(current))
            }}
          >
            <label className="sr-only" htmlFor={`page-${slug}`}>
              Page number
            </label>
            <input
              id={`page-${slug}`}
              inputMode="numeric"
              value={pageInput}
              disabled={status.kind !== 'ready'}
              onChange={(e) => setPageInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
              onBlur={() => setPageInput(String(current))}
              className="h-8 w-10 rounded-md border border-[#292929] bg-[#090909] text-center text-sm text-foreground outline-none focus:border-[#C60024]"
            />
            <span aria-hidden="true">/</span>
            <span>{total || '–'}</span>
          </form>
          <button type="button" className={btn} onClick={() => goTo(current + 1)} disabled={status.kind !== 'ready' || current >= total} aria-label="Next page">
            <ChevronRight aria-hidden="true" />
          </button>
        </div>

        <div className="flex items-center gap-0.5">
          <button type="button" className={btn} onClick={zoomOut} disabled={status.kind !== 'ready' || scale <= MIN_SCALE} aria-label="Zoom out">
            <ZoomOut aria-hidden="true" />
          </button>
          <span className="hidden w-12 text-center text-sm tabular-nums text-muted-foreground sm:inline" aria-live="polite">
            {Math.round(scale * 100)}%
          </span>
          <button type="button" className={btn} onClick={zoomIn} disabled={status.kind !== 'ready' || scale >= MAX_SCALE} aria-label="Zoom in">
            <ZoomIn aria-hidden="true" />
          </button>
          <button type="button" className={cn(btn, fit && 'text-[#e5354f]')} onClick={toFit} disabled={status.kind !== 'ready'} aria-pressed={fit} aria-label="Fit to width">
            <MoveHorizontal aria-hidden="true" />
          </button>
          <span className="mx-1 hidden h-6 w-px bg-[#292929] sm:block" aria-hidden="true" />
          <button type="button" className={btn} onClick={toggleFullscreen} aria-label={isFull ? 'Exit full screen' : 'Full screen'} aria-pressed={isFull}>
            {isFull ? <Minimize aria-hidden="true" /> : <Maximize aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Pages */}
      <div ref={scrollRef} onScroll={onScroll} tabIndex={0} className="relative flex-1 overflow-auto overscroll-contain outline-none [scrollbar-color:#333_transparent]">
        {status.kind === 'loading' && (
          <div className="absolute inset-0 grid place-items-center">
            <p className="inline-flex items-center gap-2 text-sm text-muted-foreground" role="status">
              <Loader2 className="size-4 animate-spin text-[#e5354f]" aria-hidden="true" />
              Loading question paper…
            </p>
          </div>
        )}
        {status.kind === 'error' && (
          <div className="absolute inset-0 grid place-items-center p-6">
            <div className="flex max-w-sm flex-col items-center gap-4 text-center" role="alert">
              <p className="text-sm text-muted-foreground">{status.message}</p>
              {status.signIn ? (
                <Link href={`/login?next=${encodeURIComponent(typeof window === 'undefined' ? '/portal' : location.pathname)}`} className="inline-flex h-10 items-center rounded-lg bg-[#C60024] px-4 text-sm font-semibold text-white hover:bg-[#A9001F]">
                  Sign in
                </Link>
              ) : (
                <button type="button" onClick={() => setAttempt((n) => n + 1)} className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#292929] px-4 text-sm font-semibold hover:border-[#C60024]/60">
                  <RotateCw className="size-4" aria-hidden="true" />
                  Try again
                </button>
              )}
            </div>
          </div>
        )}
        {status.kind === 'ready' && (
          <div className="flex w-max min-w-full flex-col items-center gap-3 px-2 py-3 sm:gap-5 sm:px-6 sm:py-6">
            {pages.map((p, i) => (
              <PdfPage key={i} info={p} index={i} total={total} scale={scale} root={scrollRef} nodeRef={(n) => (pageRefs.current[i] = n)} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

/** One page: sized immediately, drawn only when near the viewport, redrawn crisp after zoom. */
function PdfPage({
  info,
  index,
  total,
  scale,
  root,
  nodeRef,
}: {
  info: PageInfo
  index: number
  total: number
  scale: number
  root: React.RefObject<HTMLDivElement | null>
  nodeRef: (n: HTMLDivElement | null) => void
}) {
  const boxRef = useRef<HTMLDivElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const taskRef = useRef<RenderTask | null>(null)
  const [visible, setVisible] = useState(false)
  const [drawnScale, setDrawnScale] = useState<number | null>(null)
  const cssW = Math.floor(info.width * scale)
  const cssH = Math.floor(info.height * scale)

  useEffect(() => {
    const el = boxRef.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { root: root.current, rootMargin: '600px 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [root])

  useEffect(() => {
    if (!visible || drawnScale === scale) return
    const canvas = canvasRef.current
    if (!canvas) return
    // Debounce while the user is still zooming.
    const t = window.setTimeout(async () => {
      taskRef.current?.cancel()
      const dpr = Math.min(window.devicePixelRatio || 1, 3)
      let ratio = dpr
      if (cssW * cssH * ratio * ratio > MAX_CANVAS_PIXELS) ratio = Math.sqrt(MAX_CANVAS_PIXELS / (cssW * cssH))
      const viewport = info.page.getViewport({ scale: scale * ratio })
      // Draw off-screen, then swap, so the old (scaled) image stays until the new one is ready.
      const off = document.createElement('canvas')
      off.width = Math.floor(viewport.width)
      off.height = Math.floor(viewport.height)
      const task = info.page.render({ canvas: off, viewport })
      taskRef.current = task
      try {
        await task.promise
        canvas.width = off.width
        canvas.height = off.height
        canvas.getContext('2d')?.drawImage(off, 0, 0)
        setDrawnScale(scale)
      } catch {
        /* cancelled by a newer render */
      } finally {
        off.width = off.height = 0
      }
    }, 90)
    return () => window.clearTimeout(t)
  }, [visible, scale, drawnScale, info.page, cssW, cssH])

  useEffect(() => () => taskRef.current?.cancel(), [])

  return (
    <div
      ref={(n) => {
        boxRef.current = n
        nodeRef(n)
      }}
      role="img"
      aria-label={`Page ${index + 1} of ${total}`}
      className="relative shrink-0 overflow-hidden rounded-sm bg-white shadow-[0_10px_40px_-12px_rgb(0_0_0/0.8)]"
      style={{ width: cssW, height: cssH }}
    >
      <canvas ref={canvasRef} className="block size-full" />
      {drawnScale === null && (
        <div className="absolute inset-0 grid place-items-center">
          <Loader2 className="size-5 animate-spin text-[#C60024]" aria-hidden="true" />
        </div>
      )}
    </div>
  )
}
