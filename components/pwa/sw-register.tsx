'use client'

import { useEffect } from 'react'

/** Registers the service worker after the page has loaded (production + HTTPS/localhost only). */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator) || !window.isSecureContext) return
    const register = () => navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' }).catch(() => {})
    if (document.readyState === 'complete') register()
    else window.addEventListener('load', register, { once: true })
  }, [])
  return null
}

/** Ask the service worker to drop its runtime cache (used on logout). */
export function purgeServiceWorkerCache() {
  try {
    navigator.serviceWorker?.controller?.postMessage({ type: 'purge' })
  } catch {}
}
