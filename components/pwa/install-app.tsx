'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Download, Plus, Share, X } from 'lucide-react'

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

type Mode = 'hidden' | 'prompt' | 'ios'

const DISMISSED_KEY = 'fa-install-dismissed-at'
const QUIET_DAYS = 7

function isStandalone() {
  return window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
}

function recentlyDismissed() {
  try {
    const at = Number(localStorage.getItem(DISMISSED_KEY))
    return at > 0 && Date.now() - at < QUIET_DAYS * 86_400_000
  } catch {
    return false
  }
}

function rememberDismissal() {
  try {
    localStorage.setItem(DISMISSED_KEY, String(Date.now()))
  } catch {}
}

/** iPhone / iPad (iPadOS reports itself as a Mac with touch). */
function iosBrowser(): 'safari' | 'other' | null {
  const ua = navigator.userAgent
  const ios = /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
  if (!ios) return null
  return /Safari\//.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|GSA\/|FBAN|FBAV|Instagram|Line\//.test(ua) ? 'safari' : 'other'
}

/**
 * "Install App" control for the home page.
 * - Chromium (Android, desktop): appears only after the browser fires
 *   `beforeinstallprompt`, i.e. only when installation is genuinely available,
 *   and opens the browser's own install dialog.
 * - iOS: Apple offers no install prompt, so it opens a short Share → Add to
 *   Home Screen guide instead.
 * Hidden when already running as an installed app, after installing, and for
 * a week after the visitor declines.
 */
export function InstallApp() {
  const [mode, setMode] = useState<Mode>('hidden')
  const [ios, setIos] = useState<'safari' | 'other'>('safari')
  const [guideOpen, setGuideOpen] = useState(false)
  const deferred = useRef<InstallPromptEvent | null>(null)

  useEffect(() => {
    if (isStandalone()) return
    const browser = iosBrowser()
    const onPrompt = (e: Event) => {
      e.preventDefault() // no automatic mini-infobar: only our quiet button
      if (browser) return // iOS installs only via Share → Add to Home Screen
      deferred.current = e as InstallPromptEvent
      if (!recentlyDismissed()) setMode('prompt')
    }
    const onInstalled = () => {
      deferred.current = null
      setMode('hidden')
      setGuideOpen(false)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)

    if (browser && !recentlyDismissed()) {
      setIos(browser)
      setMode('ios')
    }
    const standalone = window.matchMedia('(display-mode: standalone)')
    const onDisplay = () => standalone.matches && onInstalled()
    standalone.addEventListener('change', onDisplay)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
      standalone.removeEventListener('change', onDisplay)
    }
  }, [])

  const closeGuide = useCallback((dismiss: boolean) => {
    setGuideOpen(false)
    if (dismiss) {
      rememberDismissal()
      setMode('hidden')
    }
  }, [])

  useEffect(() => {
    if (!guideOpen) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeGuide(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [guideOpen, closeGuide])

  const onClick = async () => {
    if (mode === 'ios') return setGuideOpen(true)
    const e = deferred.current
    if (!e) return setMode('hidden')
    deferred.current = null // a prompt event can only be used once
    try {
      await e.prompt()
      const { outcome } = await e.userChoice
      if (outcome === 'dismissed') rememberDismissal()
    } catch {
      // The browser refused (e.g. already showing): just hide quietly.
    }
    setMode('hidden')
  }

  if (mode === 'hidden') return null

  return (
    <>
      <button
        type="button"
        onClick={onClick}
        data-cursor="hover"
        aria-haspopup={mode === 'ios' ? 'dialog' : undefined}
        aria-label="Install App"
        className="fa-install group inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-primary/45 bg-black/60 px-2.5 min-[420px]:px-3 text-sm font-semibold text-foreground transition-[border-color,background-color] duration-200 hover:border-primary hover:bg-primary/12 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        <Download className="size-4 text-primary transition-transform duration-200 group-hover:translate-y-0.5" aria-hidden="true" />
        <span className="hidden min-[420px]:inline sm:hidden">Install</span>
        <span className="hidden sm:inline">Install App</span>
      </button>

      {guideOpen && (
        <div className="fixed inset-0 z-[80] flex items-end justify-center p-3 sm:items-center" onClick={() => closeGuide(false)}>
          <div aria-hidden="true" className="absolute inset-0 bg-black/60 backdrop-blur-[2px]" />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="fa-ios-title"
            onClick={(e) => e.stopPropagation()}
            className="fa-ios-sheet relative w-full max-w-sm rounded-2xl border border-white/10 bg-[#111111] p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-[#F5F5F5] shadow-[0_30px_60px_-20px_rgba(0,0,0,0.9)]"
          >
            <button
              type="button"
              onClick={() => closeGuide(false)}
              aria-label="Close"
              className="absolute right-3 top-3 inline-flex size-8 items-center justify-center rounded-full text-[#999] hover:bg-white/10 hover:text-white"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
            <div className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element -- tiny local icon */}
              <img src="/icon-192.png" alt="" width={44} height={44} className="size-11 rounded-xl" />
              <div>
                <h2 id="fa-ios-title" className="text-base font-bold">
                  Install Exam Arena
                </h2>
                <p className="text-xs text-[#999]">Add it to your Home Screen for one-tap access.</p>
              </div>
            </div>
            {ios === 'other' && (
              <p className="mt-4 rounded-lg border border-primary/30 bg-primary/10 px-3 py-2 text-xs leading-relaxed">
                On iPhone and iPad, apps are added from <strong>Safari</strong>. Open this page in Safari first.
              </p>
            )}
            <ol className="mt-4 flex flex-col gap-3 text-sm">
              <li className="flex items-center gap-3">
                <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-white/[0.06] text-xs font-bold">1</span>
                <span>
                  Tap <Share className="mx-0.5 inline size-4 -translate-y-px text-[#3d8bfd]" aria-label="Share" /> <strong>Share</strong> in Safari&rsquo;s toolbar.
                </span>
              </li>
              <li className="flex items-center gap-3">
                <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-white/[0.06] text-xs font-bold">2</span>
                <span>
                  Scroll and choose <Plus className="mx-0.5 inline size-4 -translate-y-px rounded-[4px] border border-white/40" aria-hidden="true" /> <strong>Add to Home Screen</strong>.
                </span>
              </li>
              <li className="flex items-center gap-3">
                <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-white/[0.06] text-xs font-bold">3</span>
                <span>
                  Tap <strong>Add</strong>. Exam Arena opens from your Home Screen.
                </span>
              </li>
            </ol>
            <div className="mt-5 flex gap-2">
              <button type="button" onClick={() => closeGuide(false)} className="h-10 flex-1 rounded-xl bg-[#C60024] text-sm font-semibold text-white hover:bg-[#A9001F]">
                Got it
              </button>
              <button type="button" onClick={() => closeGuide(true)} className="h-10 rounded-xl px-4 text-sm font-medium text-[#999] hover:bg-white/[0.06] hover:text-white">
                Not now
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
