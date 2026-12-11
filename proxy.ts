import { NextResponse, type NextRequest } from 'next/server'
import { clearedCookies, COOKIE, peekJwt, REFRESH_MARGIN_SECONDS, refreshTokens, sessionCookies, type CookieSpec } from '@/lib/auth/supabase-auth'

/**
 * Optimistic gate + token refresh for protected routes.
 *
 * - Keeps the Supabase access token fresh (refresh token rotation), writing
 *   the new httpOnly cookies to both the response and the forwarded request
 *   so the page / server action sees them immediately.
 * - Sends visitors without a session to /login.
 *
 * Authorization itself (which section may see what) is enforced on the
 * server in lib/auth/session.ts + lib/exams/data.ts, not here.
 */
const PROTECTED = /^\/(portal|exam|paper)(\/|$)/
/** Pages that read the session cookie (others only need the CSP). */
const SESSION_AWARE = /^\/(portal|exam|paper|login)?(\/|$)/

/**
 * Strict, nonce-based Content Security Policy (fresh nonce per request; every
 * page is rendered per request, so Next.js stamps the nonce on its scripts).
 * Styles allow 'unsafe-inline' because React style attributes and KaTeX need it.
 */
function contentSecurityPolicy(nonce: string) {
  const dev = process.env.NODE_ENV === 'development'
  const https = Boolean(process.env.VERCEL)
  // Question-paper PDFs are fetched (by pdf.js) from short-lived signed Supabase Storage URLs.
  const storage = (() => {
    try {
      return new URL(process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').origin
    } catch {
      return ''
    }
  })()
  return [
    "default-src 'self'",
    // 'unsafe-inline' and https: are ignored by every browser that understands nonces +
    // 'strict-dynamic'; they only keep very old browsers working (standard strict-CSP fallback).
    // 'wasm-unsafe-eval' lets pdf.js compile its WebAssembly image decoders (not JS eval).
    `script-src 'nonce-${nonce}' 'strict-dynamic' 'wasm-unsafe-eval' 'unsafe-inline' https:${dev ? " 'unsafe-eval'" : ''}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    `connect-src 'self'${storage ? ` ${storage}` : ''}${dev ? ' ws: wss:' : ''}`,
    "worker-src 'self'",
    "manifest-src 'self'",
    "media-src 'self'",
    "frame-src 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(https ? ['upgrade-insecure-requests'] : []),
  ].join('; ')
}

function withCsp(request: NextRequest) {
  const nonce = btoa(crypto.randomUUID())
  const csp = contentSecurityPolicy(nonce)
  request.headers.set('x-nonce', nonce)
  request.headers.set('Content-Security-Policy', csp)
  return csp
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl
  const csp = withCsp(request)
  if (!SESSION_AWARE.test(pathname)) {
    const res = NextResponse.next({ request })
    res.headers.set('Content-Security-Policy', csp)
    return res
  }
  const isProtected = PROTECTED.test(pathname)
  const now = Date.now() / 1000

  const access = request.cookies.get(COOKIE.access)?.value
  const refresh = request.cookies.get(COOKIE.refresh)?.value
  const endsAt = Number(request.cookies.get(COOKIE.expires)?.value)
  const hadSession = Boolean(refresh)

  let updated: CookieSpec[] | null = null
  let valid = false

  if (refresh && endsAt > now) {
    const exp = access ? peekJwt(access)?.exp : undefined
    if (exp && exp - now > REFRESH_MARGIN_SECONDS) {
      valid = true
    } else {
      const session = await refreshTokens(refresh)
      if (session) {
        updated = sessionCookies(session, endsAt)
        valid = true
      }
    }
  }
  if (!valid && hadSession) updated = clearedCookies()

  if (isProtected && !valid) {
    // The paper-file endpoint is fetched by the viewer: answer with a status, not a login page.
    if (pathname.startsWith('/paper/')) {
      const res = NextResponse.json({ error: 'unauthorized' }, { status: 401, headers: { 'Cache-Control': 'private, no-store' } })
      updated?.forEach((c) => res.cookies.set(c.name, c.value, c.options))
      return res
    }
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    url.search = ''
    if (request.method === 'GET') url.searchParams.set('next', pathname + search)
    if (hadSession) url.searchParams.set('reason', 'expired')
    const res = NextResponse.redirect(url)
    res.headers.set('Cache-Control', 'private, no-store')
    updated?.forEach((c) => res.cookies.set(c.name, c.value, c.options))
    return res
  }

  if (updated) updated.forEach((c) => request.cookies.set(c.name, c.value))
  const res = NextResponse.next({ request })
  updated?.forEach((c) => res.cookies.set(c.name, c.value, c.options))
  res.headers.set('Content-Security-Policy', csp)
  // Authenticated and session-dependent pages must never be stored by any cache.
  res.headers.set('Cache-Control', 'private, no-store')
  return res
}

export const config = {
  matcher: [
    {
      // Every page; not static files, the service worker, the manifest or prefetches.
      source: '/((?!_next/static|_next/image|pdfjs/|sw\\.js|manifest\\.webmanifest|.*\\.(?:png|jpg|jpeg|gif|svg|webp|avif|ico|txt|xml|woff2?)$).*)',
      missing: [
        { type: 'header', key: 'next-router-prefetch' },
        { type: 'header', key: 'purpose', value: 'prefetch' },
      ],
    },
  ],
}
