/*
 * Failure Academy Exam Arena: service worker.
 *
 * Deliberately small and conservative:
 *   - Caches ONLY public, non-personal static files: hashed build assets
 *     (/_next/static/*), the home-page images, icons, and a static offline page.
 *   - NEVER caches HTML pages, RSC payloads, server-action POSTs, auth
 *     responses, exam questions or results. Those always go to the network;
 *     if the network is down, page navigations get the offline page and
 *     everything else simply fails, so the app shows its own connection error.
 *   - Non-GET requests (login, logout, exam submission) are never intercepted.
 */
const VERSION = 'v1'
const SHELL = `fa-shell-${VERSION}`
const ASSETS = `fa-assets-${VERSION}`
const OFFLINE_URL = '/offline'
const PRECACHE = [OFFLINE_URL, '/logo.png', '/icon-192.png', '/icon-512.png']
const MAX_ASSETS = 120

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL)
      .then((c) => c.addAll(PRECACHE.map((u) => new Request(u, { cache: 'reload', credentials: 'omit' }))))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== SHELL && k !== ASSETS).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

/** Logout (or any page) can ask to drop everything except the public shell. */
self.addEventListener('message', (event) => {
  if (event.origin && event.origin !== self.location.origin) return
  if (event.data && event.data.type === 'purge') event.waitUntil(caches.delete(ASSETS))
})

const isStaticAsset = (url) =>
  url.pathname.startsWith('/_next/static/') ||
  url.pathname.startsWith('/img/home/') ||
  /^\/(logo|icon-[\w-]+|apple-icon)\.png$/.test(url.pathname) ||
  url.pathname === '/favicon.ico'

async function trimAssets() {
  const cache = await caches.open(ASSETS)
  const keys = await cache.keys()
  for (let i = 0; i < keys.length - MAX_ASSETS; i++) await cache.delete(keys[i])
}

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return // auth, logout and exam submission: untouched
  const url = new URL(req.url)
  if (url.origin !== self.location.origin) return

  // Page navigations: always the network (fresh, session-aware HTML); offline → offline page.
  if (req.mode === 'navigate') {
    event.respondWith(fetch(req).catch(() => caches.match(OFFLINE_URL, { cacheName: SHELL })))
    return
  }

  // Hashed/public static files: cache-first, then network (and remember the copy).
  if (isStaticAsset(url) && !req.headers.has('range')) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            const cc = res.headers.get('cache-control') || ''
            if (res.ok && res.type === 'basic' && !/no-store|private/.test(cc)) {
              const copy = res.clone()
              event.waitUntil(caches.open(ASSETS).then((c) => c.put(req, copy)).then(trimAssets))
            }
            return res
          }),
      ),
    )
  }
  // Everything else (RSC data, the manifest, analytics…) is not handled: plain network.
})
