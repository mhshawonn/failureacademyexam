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
const PROTECTED = /^\/(portal|exam)(\/|$)/

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl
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
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    url.search = ''
    if (request.method === 'GET') url.searchParams.set('next', pathname + search)
    if (hadSession) url.searchParams.set('reason', 'expired')
    const res = NextResponse.redirect(url)
    updated?.forEach((c) => res.cookies.set(c.name, c.value, c.options))
    return res
  }

  if (updated) updated.forEach((c) => request.cookies.set(c.name, c.value))
  const res = NextResponse.next({ request })
  updated?.forEach((c) => res.cookies.set(c.name, c.value, c.options))
  // Authenticated pages must never be stored by shared caches.
  if (isProtected) res.headers.set('Cache-Control', 'private, no-store')
  return res
}

export const config = {
  matcher: ['/portal/:path*', '/exam/:path*', '/login', '/'],
}
