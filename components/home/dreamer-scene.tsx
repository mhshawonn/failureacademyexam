'use client'

import { useEffect, useRef, type CSSProperties } from 'react'
import { prefersReducedMotion, useGsapEffect, useInView } from '@/lib/motion'
import { cn } from '@/lib/utils'

/**
 * "The Dreamer — beyond failure".
 *
 * A student at a night desk, mid-exam, lit by one warm lamp; through the
 * window behind them a university campus glows like a promise. Hand-authored
 * SVG on four depth planes (sky, room, student, desk) so it can move like a
 * camera: pointer parallax on fine pointers, scroll parallax via GSAP, and a
 * handful of slow loops — breathing, lamp warmth, drifting dust, the dream's
 * glow. Everything pauses off-screen and collapses to a still under
 * prefers-reduced-motion. No WebGL, no image requests, no layout shift
 * (the viewBox reserves the box).
 */

const STARS: [number, number, number][] = [
  [140, 72, 1.1], [176, 118, 0.8], [214, 84, 1.3], [252, 132, 0.7], [288, 70, 1], [318, 112, 0.8],
  [352, 80, 1.2], [392, 126, 0.7], [430, 70, 0.9], [462, 132, 1.1], [512, 86, 0.8], [528, 150, 0.7],
  [150, 196, 0.8], [196, 228, 1], [262, 186, 0.7], [300, 214, 1.1], [376, 196, 0.8], [418, 238, 0.7],
  [470, 206, 1], [520, 240, 0.8], [168, 268, 0.7], [448, 276, 0.8],
]

// Lit windows of the campus: [x, y, w, h]
const HALL_WINDOWS: [number, number, number, number][] = []
for (let c = 0; c < 9; c++) {
  HALL_WINDOWS.push([158 + c * 18, 352, 6, 10])
  HALL_WINDOWS.push([158 + c * 18, 374, 6, 10])
}
const WING_WINDOWS: [number, number, number, number][] = []
for (let c = 0; c < 6; c++) {
  WING_WINDOWS.push([356 + c * 18, 366, 6, 9])
  WING_WINDOWS.push([356 + c * 18, 384, 6, 9])
}

// Dust motes in the lamp beam: [x, y, r, duration s, delay s]
const DUST: [number, number, number, number, number][] = [
  [262, 418, 1.4, 11, 0], [292, 448, 1, 13, 2.2], [318, 430, 1.6, 12, 4.1], [244, 450, 1.1, 14, 1.3],
  [336, 462, 1.2, 10, 5.6], [276, 402, 0.9, 15, 3.4], [304, 476, 1.3, 12, 6.8], [356, 440, 0.9, 13, 8.1],
]

const vars = (v: Record<string, string | number>) => v as CSSProperties

export function DreamerScene({ className }: { className?: string }) {
  const root = useRef<HTMLDivElement>(null)
  const inView = useInView(root)

  // Pointer parallax ("camera") on fine pointers only. CSS does the easing.
  useEffect(() => {
    const el = root.current
    const host = el?.closest('section')
    if (!el || !host || prefersReducedMotion() || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
    let frame = 0
    const move = (e: PointerEvent) => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const r = host.getBoundingClientRect()
        el.style.setProperty('--px', (((e.clientX - r.left) / r.width - 0.5) * 2).toFixed(3))
        el.style.setProperty('--py', (((e.clientY - r.top) / r.height - 0.5) * 2).toFixed(3))
      })
    }
    const leave = () => {
      el.style.setProperty('--px', '0')
      el.style.setProperty('--py', '0')
    }
    host.addEventListener('pointermove', move, { passive: true })
    host.addEventListener('pointerleave', leave)
    return () => {
      cancelAnimationFrame(frame)
      host.removeEventListener('pointermove', move)
      host.removeEventListener('pointerleave', leave)
    }
  }, [])

  // Scroll parallax: as the hero leaves, the planes separate in depth.
  useGsapEffect(root, ({ gsap }, el) => {
    gsap.fromTo(
      el,
      { '--sp': 0 },
      {
        '--sp': 1,
        ease: 'none',
        scrollTrigger: { trigger: el.closest('section') ?? el, start: 'top top', end: 'bottom top', scrub: 0.6 },
      },
    )
  })

  return (
    <div
      ref={root}
      role="img"
      aria-label="Illustration: a student taking an exam at a desk late at night, lit by a desk lamp, while a university campus glows through the window behind them."
      data-paused={!inView}
      className={cn('fa-dreamer relative mx-auto aspect-[5/6] w-full max-w-[520px] select-none', className)}
      style={vars({ '--px': 0, '--py': 0, '--sp': 0 })}
    >
      <svg viewBox="30 24 540 648" className="fa-dreamer-mask absolute inset-0 size-full overflow-visible" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id="dr-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#120f2e" />
            <stop offset="0.55" stopColor="#251c55" />
            <stop offset="0.85" stopColor="#3f2b67" />
            <stop offset="1" stopColor="#5b3a62" />
          </linearGradient>
          <radialGradient id="dr-dream" cx="260" cy="372" r="230" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#ffd88a" stopOpacity="0.75" />
            <stop offset="0.35" stopColor="#e9a85a" stopOpacity="0.32" />
            <stop offset="0.7" stopColor="#7b4f9a" stopOpacity="0.12" />
            <stop offset="1" stopColor="#7b4f9a" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="dr-clock" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#fff4d4" />
            <stop offset="0.5" stopColor="#ffd27a" stopOpacity="0.9" />
            <stop offset="1" stopColor="#ffd27a" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="dr-wall" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#121934" />
            <stop offset="1" stopColor="#0d1326" />
          </linearGradient>
          <linearGradient id="dr-glass" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ffffff" stopOpacity="0.07" />
            <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="dr-skin" x1="345" y1="372" x2="450" y2="282" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#e3a777" />
            <stop offset="0.32" stopColor="#b06f4b" />
            <stop offset="0.7" stopColor="#4d2d35" />
            <stop offset="1" stopColor="#25192a" />
          </linearGradient>
          <linearGradient id="dr-neck" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#7a4636" />
            <stop offset="1" stopColor="#2a1b28" />
          </linearGradient>
          <linearGradient id="dr-hoodie" x1="330" y1="470" x2="560" y2="390" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#4a3f63" />
            <stop offset="0.35" stopColor="#262c52" />
            <stop offset="1" stopColor="#10142b" />
          </linearGradient>
          <linearGradient id="dr-sleeve" x1="310" y1="490" x2="440" y2="420" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#6b5468" />
            <stop offset="0.45" stopColor="#2f3159" />
            <stop offset="1" stopColor="#151a36" />
          </linearGradient>
          <linearGradient id="dr-rim" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#b9b4ff" stopOpacity="0" />
            <stop offset="1" stopColor="#b9b4ff" stopOpacity="0.85" />
          </linearGradient>
          <linearGradient id="dr-desk" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3a2722" />
            <stop offset="1" stopColor="#21161d" />
          </linearGradient>
          <linearGradient id="dr-desk-front" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1a1119" />
            <stop offset="1" stopColor="#0e1527" />
          </linearGradient>
          <linearGradient id="dr-paper" x1="214" y1="480" x2="356" y2="504" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#fff3dc" />
            <stop offset="1" stopColor="#cfc3b0" />
          </linearGradient>
          <linearGradient id="dr-brass" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#f0c77a" />
            <stop offset="0.5" stopColor="#a8783a" />
            <stop offset="1" stopColor="#4d3420" />
          </linearGradient>
          <linearGradient id="dr-beam" x1="240" y1="380" x2="300" y2="510" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#ffdc96" stopOpacity="0.55" />
            <stop offset="1" stopColor="#ffdc96" stopOpacity="0" />
          </linearGradient>
          <radialGradient id="dr-warm" cx="250" cy="380" r="240" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#ffc46e" stopOpacity="0.38" />
            <stop offset="0.45" stopColor="#ff9f4a" stopOpacity="0.12" />
            <stop offset="1" stopColor="#ff9f4a" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="dr-pool" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#ffd590" stopOpacity="0.55" />
            <stop offset="1" stopColor="#ffd590" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="dr-bulb" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#fffaf0" />
            <stop offset="0.4" stopColor="#ffe1a3" stopOpacity="0.9" />
            <stop offset="1" stopColor="#ffc36b" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="dr-mote" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#fff1cc" />
            <stop offset="1" stopColor="#ffd58a" stopOpacity="0" />
          </radialGradient>
          <clipPath id="dr-window">
            <rect x="118" y="48" width="424" height="394" rx="3" />
          </clipPath>
        </defs>

        <g className="fa-dreamer-camera">
          {/* ── Plane 1: sky + the dream ─────────────────────────────── */}
          <g className="dr-plane" style={vars({ '--d': 4, '--s': 46 })}>
            <g className="dr-par">
              <g className="dr-in" style={vars({ '--delay': '0ms' })}>
                <g clipPath="url(#dr-window)">
                  <rect x="100" y="30" width="460" height="430" fill="url(#dr-sky)" />
                  {STARS.map(([x, y, r], i) => (
                    <circle
                      key={i}
                      cx={x}
                      cy={y}
                      r={r}
                      fill="#e9e6ff"
                      className="dr-twinkle"
                      style={vars({ '--dur': `${4 + (i % 5)}s`, '--delay': `${(i * 0.37) % 4}s` })}
                    />
                  ))}
                  {/* crescent moon */}
                  <circle cx="486" cy="104" r="15" fill="#f4ecd8" opacity="0.85" />
                  <circle cx="492" cy="99" r="13.5" fill="#1b1543" />

                  {/* the dream: warm glow rising behind the campus */}
                  <rect className="dr-dream" x="100" y="120" width="460" height="330" fill="url(#dr-dream)" />

                  {/* campus silhouette */}
                  <g fill="#1a1533">
                    {/* far hills + trees */}
                    <path d="M100 408 C 160 392 200 400 250 396 C 320 390 380 400 440 394 C 490 390 530 398 560 394 L 560 450 L 100 450 Z" fill="#150f2b" />
                    {/* main hall */}
                    <rect x="148" y="342" width="178" height="62" />
                    <path d="M144 344 L 237 326 L 330 344 Z" />
                    {/* drum + dome + lantern */}
                    <rect x="212" y="306" width="50" height="26" />
                    <path d="M206 308 A 31 31 0 0 1 268 308 Z" />
                    <rect x="233" y="270" width="8" height="10" />
                    <path d="M237 256 L 240 270 L 234 270 Z" />
                    {/* clock tower */}
                    <rect x="338" y="236" width="26" height="168" />
                    <path d="M334 238 L 351 200 L 368 238 Z" />
                    {/* right wing */}
                    <rect x="350" y="358" width="120" height="46" />
                    <rect x="470" y="372" width="70" height="32" />
                    {/* trees */}
                    <circle cx="134" cy="398" r="16" fill="#120d26" />
                    <circle cx="512" cy="394" r="18" fill="#120d26" />
                    <circle cx="540" cy="400" r="13" fill="#120d26" />
                  </g>
                  {/* dome rim light */}
                  <path d="M208 307 A 30 30 0 0 1 266 307" fill="none" stroke="#ffd27a" strokeOpacity="0.55" strokeWidth="1.4" />
                  {/* columns on the portico */}
                  {[0, 1, 2, 3, 4, 5].map((c) => (
                    <rect key={c} x={206 + c * 12} y={346} width="3" height="56" fill="#3b2c5c" />
                  ))}
                  {/* lit windows */}
                  <g fill="#ffcf73">
                    {[...HALL_WINDOWS, ...WING_WINDOWS].map(([x, y, w, h], i) =>
                      x > 200 && x < 278 && y < 360 ? null : (
                        <rect
                          key={i}
                          x={x}
                          y={y}
                          width={w}
                          height={h}
                          rx="1"
                          className={i % 7 === 3 ? 'dr-twinkle' : undefined}
                          opacity={0.55 + ((i * 13) % 5) * 0.09}
                          style={i % 7 === 3 ? vars({ '--dur': '6s', '--delay': `${i % 4}s` }) : undefined}
                        />
                      ),
                    )}
                  </g>
                  {/* clock face */}
                  <circle className="dr-dream" cx="351" cy="262" r="20" fill="url(#dr-clock)" />
                  <circle cx="351" cy="262" r="7.5" fill="#fff0c8" />
                  <path d="M351 262 L 351 257 M351 262 L 355 263" stroke="#6b4a2a" strokeWidth="1.2" strokeLinecap="round" />
                </g>
              </g>
            </g>
          </g>

          {/* ── Plane 2: the room — wall, window frame, sill ─────────── */}
          <g className="dr-plane" style={vars({ '--d': 7, '--s': 22 })}>
            <g className="dr-par">
              <g className="dr-in" style={vars({ '--delay': '80ms' })}>
                <path
                  fillRule="evenodd"
                  fill="url(#dr-wall)"
                  d="M-40 -20 H640 V560 H-40 Z M118 48 V442 H542 V48 Z"
                />
                {/* glass reflection */}
                <path d="M130 56 L 230 56 L 130 250 Z" fill="url(#dr-glass)" />
                <path d="M250 56 L 280 56 L 160 300 L 140 300 Z" fill="#ffffff" opacity="0.025" />
                {/* frame */}
                <rect x="112" y="42" width="436" height="406" rx="4" fill="none" stroke="#070a18" strokeWidth="12" />
                <rect x="106" y="36" width="448" height="418" rx="6" fill="none" stroke="#1d2546" strokeWidth="2" />
                <path d="M118 154 H542 M259 48 V154 M401 48 V154" stroke="#070a18" strokeWidth="7" />
                {/* sill, lamp-lit on its top edge */}
                <rect x="94" y="446" width="472" height="14" rx="2" fill="#18203f" />
                <path d="M94 446.5 H566" stroke="#ffcf8a" strokeOpacity="0.28" strokeWidth="1.2" />
              </g>
            </g>
          </g>

          {/* ── Plane 3: the student at the desk ─────────────────────── */}
          <g className="dr-plane" style={vars({ '--d': 13, '--s': -14 })}>
            <g className="dr-par">
              <g className="dr-in" style={vars({ '--delay': '220ms' })}>
                {/* chair back */}
                <rect x="502" y="420" width="46" height="150" rx="14" fill="#0a0e1f" />
                <path d="M546 432 V560" stroke="#b9b4ff" strokeOpacity="0.25" strokeWidth="1.5" />

                <g className="dr-breathe">
                  {/* torso (hoodie), leaning toward the desk */}
                  <path
                    fill="url(#dr-hoodie)"
                    d="M392 398 C 370 404 350 420 343 442 C 337 460 335 476 337 494 L 562 520 L 548 470 C 538 440 508 410 472 398 C 452 392 428 390 410 392 Z"
                  />
                  <path d="M472 398 C 508 410 538 440 548 470 L 556 506" fill="none" stroke="url(#dr-rim)" strokeWidth="2.2" />
                  {/* hood bunched behind the neck */}
                  <path d="M414 394 C 436 378 470 384 486 404 C 470 412 444 408 424 404 Z" fill="#161b38" />
                  <path d="M438 384 C 458 382 476 390 486 404" fill="none" stroke="#b9b4ff" strokeOpacity="0.45" strokeWidth="1.4" />

                  {/* neck */}
                  <path d="M388 376 C 392 390 394 398 391 408 L 434 404 C 430 392 430 384 432 372 Z" fill="url(#dr-neck)" />

                  {/* head, tilted down toward the paper */}
                  <g className="dr-head">
                    <g transform="rotate(-17 404 392)">
                      <path
                        fill="url(#dr-skin)"
                        d="M405 272 C 380 272 362 285 360 305 C 359 312 356 316 355 320 C 354 326 352 332 346 340 C 345 343 348 346 354 346 C 354 350 352 353 354 356 C 352 359 354 362 357 363 C 356 368 358 374 364 378 C 375 384 390 386 398 384 C 420 380 448 360 449 325 C 450 292 432 272 405 272 Z"
                      />
                      {/* lamp catching the profile */}
                      <path
                        d="M360 305 C 359 312 356 316 355 320 C 354 326 352 332 346 340 C 345 343 348 346 354 346 C 354 350 352 353 354 356 C 352 359 354 362 357 363 C 356 368 358 374 364 378"
                        fill="none"
                        stroke="#ffd49a"
                        strokeOpacity="0.75"
                        strokeWidth="1.4"
                      />
                      {/* hair */}
                      <path
                        fill="#100d1a"
                        d="M358 306 C 352 286 366 264 392 258 C 412 253 436 258 449 273 C 461 288 460 314 453 336 C 449 349 444 357 438 361 L 431 330 C 420 318 400 312 386 311 C 376 310 366 311 358 306 Z"
                      />
                      <path d="M358 306 C 354 296 357 290 352 286 C 360 286 365 291 368 296 C 368 288 372 282 378 280" fill="#100d1a" />
                      <path d="M449 273 C 461 288 460 314 453 336" fill="none" stroke="#b9b4ff" strokeOpacity="0.6" strokeWidth="1.8" />
                      <path d="M370 268 C 384 259 402 256 418 258" fill="none" stroke="#3a3157" strokeWidth="1.4" />

                      {/* brow + eye: lowered, focused */}
                      <path d="M359 313 Q 369 307 381 312" fill="none" stroke="#1a1018" strokeWidth="2.6" strokeLinecap="round" />
                      <path d="M363 322 Q 369 318.5 376 321.5 Q 370 324.5 363 322 Z" fill="#160d14" />
                      <circle cx="366.4" cy="321.3" r="1.1" fill="#ffe8b8" />
                      <path d="M352 356.5 L 357.5 357.2" stroke="#4a2427" strokeWidth="1.1" strokeLinecap="round" />

                      {/* headphones */}
                      <path d="M418 322 C 423 298 421 274 407 259" fill="none" stroke="#1c2244" strokeWidth="8" strokeLinecap="round" />
                      <path d="M422 317 C 425 296 423 276 412 262" fill="none" stroke="#b9b4ff" strokeOpacity="0.45" strokeWidth="1.4" />
                      <ellipse cx="421" cy="337" rx="14.5" ry="19.5" fill="#141a33" stroke="#2c3462" strokeWidth="1.5" />
                      <ellipse cx="421" cy="337" rx="6.5" ry="9.5" fill="none" stroke="#f0c77a" strokeOpacity="0.75" strokeWidth="1.3" />
                      <path d="M433 327 C 436 333 436 342 433 348" fill="none" stroke="#b9b4ff" strokeOpacity="0.55" strokeWidth="1.3" />
                    </g>
                  </g>

                </g>


                {/* ── the desk — books, lamp, exam paper ── */}
                {/* desk top + front */}
                <path d="M-40 468 L 640 458 L 640 508 L -40 514 Z" fill="url(#dr-desk)" />
                <path d="M-40 468 L 640 458" stroke="#ffcf8a" strokeOpacity="0.16" strokeWidth="1.2" />
                <path d="M-40 514 L 640 508 L 640 720 L -40 720 Z" fill="url(#dr-desk-front)" />
                <path d="M-40 514 L 640 508" stroke="#ffcf8a" strokeOpacity="0.2" strokeWidth="1" />

                {/* stack of books */}
                <g>
                  <rect x="22" y="470" width="110" height="20" rx="2" fill="#6e1c28" />
                  <path d="M26 462 L 136 460 L 132 470 L 22 470 Z" fill="#8a2a36" />
                  <path d="M34 470 V490 M122 470 V490" stroke="#e7c27a" strokeOpacity="0.55" strokeWidth="1.2" />
                  <rect x="30" y="452" width="94" height="10" rx="1.5" fill="#202a55" />
                  <path d="M34 445 L 128 443 L 124 452 L 30 452 Z" fill="#2e3a6e" />
                  <rect x="18" y="436" width="102" height="9" rx="1.5" fill="#a88b5e" />
                  <path d="M22 430 L 124 428 L 120 436 L 18 436 Z" fill="#c9ad7c" />
                  <path d="M120 436 V445 M132 470 V490" stroke="#ffd49a" strokeOpacity="0.5" strokeWidth="1.4" />
                  {/* page edges */}
                  <path d="M20 440 H118 M32 456 H122 M24 476 H130" stroke="#e9dfcc" strokeOpacity="0.35" strokeWidth="0.8" />
                </g>

                {/* question papers */}
                <path d="M206 488 L 330 474 L 352 496 L 216 512 Z" fill="#b9ad99" opacity="0.8" />
                <path d="M214 484 L 338 478 L 356 500 L 222 506 Z" fill="url(#dr-paper)" />
                <g stroke="#6f6656" strokeOpacity="0.55" strokeWidth="0.9">
                  <path d="M228 487 L 292 484" />
                  <path d="M230 491 L 318 487" />
                  <path d="M232 495 L 306 491.5" />
                  <path d="M234 500 L 286 497.5" />
                </g>
                <g fill="none" stroke="#6f6656" strokeOpacity="0.6" strokeWidth="0.8">
                  <ellipse cx="318" cy="492" rx="2.4" ry="1.4" />
                  <ellipse cx="326" cy="491.6" rx="2.4" ry="1.4" />
                  <ellipse cx="334" cy="491.2" rx="2.4" ry="1.4" />
                  <ellipse cx="322" cy="497.4" rx="2.4" ry="1.4" />
                  <ellipse cx="338" cy="496.8" rx="2.4" ry="1.4" />
                </g>
                <ellipse cx="326" cy="491.6" rx="2" ry="1.1" fill="#7a1f2b" />
                <ellipse cx="330" cy="497.1" rx="2" ry="1.1" fill="#7a1f2b" />

                {/* desk lamp */}
                <ellipse cx="176" cy="494" rx="30" ry="7" fill="#2a1d18" />
                <path d="M150 494 C 152 482 200 482 202 494 Z" fill="url(#dr-brass)" />
                <path d="M176 486 L 160 416 L 214 356" fill="none" stroke="url(#dr-brass)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="160" cy="416" r="5.5" fill="#8a6230" />
                <circle cx="214" cy="356" r="5" fill="#8a6230" />
                <path d="M196 343 L 234 328 L 266 372 L 224 390 Z" fill="url(#dr-brass)" />
                <path d="M224 390 L 266 372" stroke="#fff2cf" strokeOpacity="0.9" strokeWidth="2" strokeLinecap="round" />

                {/* writing arm (above the desk): shoulder → elbow on the desk → hand on the paper */}
                <path d="M436 420 L 394 478" fill="none" stroke="url(#dr-sleeve)" strokeWidth="32" strokeLinecap="round" />
                <path d="M394 478 L 322 481" fill="none" stroke="url(#dr-sleeve)" strokeWidth="25" strokeLinecap="round" />
                <path d="M452 424 C 444 440 430 458 414 474" fill="none" stroke="#b9b4ff" strokeOpacity="0.3" strokeWidth="1.4" />
                {/* hand + pen */}
                <path d="M300 476 C 304 468 318 468 326 472 C 330 478 328 488 318 490 C 310 491 302 488 300 482 Z" fill="#c68559" />
                <path d="M301 476 C 304 470 312 469 318 470" fill="none" stroke="#ffd49a" strokeOpacity="0.7" strokeWidth="1.2" />
                <path d="M297 489 L 321 455" stroke="#1d1a26" strokeWidth="3.6" strokeLinecap="round" />
                <path d="M313 466 L 321 455" stroke="#f0c77a" strokeWidth="3.6" strokeLinecap="round" />
                <path d="M306 486 C 300 484 298 480 302 476" fill="none" stroke="#a5653f" strokeWidth="5" strokeLinecap="round" />

                {/* light — the lamp switches on after the entrance */}
                <g className="dr-lamp-on">
                  <g className="dr-lamp">
                    <rect x="-40" y="120" width="680" height="560" fill="url(#dr-warm)" style={{ mixBlendMode: 'screen' }} />
                    <path d="M226 388 L 266 372 L 420 506 L 168 512 Z" fill="url(#dr-beam)" style={{ mixBlendMode: 'screen' }} />
                    <ellipse cx="292" cy="494" rx="140" ry="24" fill="url(#dr-pool)" style={{ mixBlendMode: 'screen' }} />
                    <ellipse cx="246" cy="382" rx="22" ry="9" fill="url(#dr-bulb)" transform="rotate(-22 246 382)" />
                  </g>
                  {DUST.map(([x, y, r, dur, delay], i) => (
                    <circle
                      key={i}
                      cx={x}
                      cy={y}
                      r={r}
                      fill="url(#dr-mote)"
                      className="dr-dust"
                      style={vars({ '--dur': `${dur}s`, '--delay': `${delay}s` })}
                    />
                  ))}
                </g>
              </g>
            </g>
          </g>
        </g>
      </svg>
    </div>
  )
}
