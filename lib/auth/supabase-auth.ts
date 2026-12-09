import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js'
import { isSectionId, type SectionId } from './sections'

/**
 * Supabase Auth plumbing shared by the proxy, server actions and the server
 * data layer. Never imported by client components: it reads server-only
 * environment variables. (No 'server-only' import so proxy.ts can use it.)
 */

export const COOKIE = {
  access: 'fa_at',
  refresh: 'fa_rt',
  /** Absolute session end (unix seconds). Refreshing never extends it. */
  expires: 'fa_sx',
} as const

/** Shared section accounts stay signed in for at most this long, then must log in again. */
export const SESSION_MAX_AGE_SECONDS = Number(process.env.SESSION_MAX_AGE_HOURS ?? 72) * 3600

/** Refresh the access token when it has less than this left. */
export const REFRESH_MARGIN_SECONDS = 120

/**
 * Supabase Auth needs an email per account; the four section accounts use
 * synthetic addresses that never receive mail. The username → email mapping
 * lives only on the server.
 */
export function accountEmail(section: SectionId) {
  const domain = process.env.SECTION_ACCOUNT_EMAIL_DOMAIN || 'sections.failureacademy.app'
  return `${section}-section@${domain}`
}

function env() {
  const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY
  if (!url || !key) throw new Error('Supabase is not configured: set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.')
  return { url, key }
}

/** A fresh, stateless auth client (no storage, no timers) for one operation. */
export function authClient(): SupabaseClient {
  const { url, key } = env()
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } })
}

export interface SessionUser {
  userId: string
  section: SectionId
}

/** Decode a JWT payload without verifying it (only for expiry hints in the proxy). */
export function peekJwt(token: string): { exp?: number } | null {
  try {
    const part = token.split('.')[1]
    if (!part) return null
    return JSON.parse(atob(part.replace(/-/g, '+').replace(/_/g, '/')))
  } catch {
    return null
  }
}

/**
 * Verify an access token with Supabase Auth itself (not just its signature):
 * this also rejects sessions that were logged out, even if a copy of the
 * token has not expired yet. The section is read from the user's
 * app_metadata on the server, which only the service role can write.
 */
export async function verifyAccessToken(token: string): Promise<SessionUser | null> {
  const exp = peekJwt(token)?.exp
  if (!exp || exp * 1000 <= Date.now()) return null
  try {
    const { data, error } = await authClient().auth.getUser(token)
    if (error || !data.user || data.user.role !== 'authenticated') return null
    const section = data.user.app_metadata?.section
    if (!isSectionId(section) || data.user.app_metadata?.account_type !== 'section') return null
    return { userId: data.user.id, section }
  } catch {
    return null
  }
}

export async function refreshTokens(refreshToken: string): Promise<Session | null> {
  try {
    const { data, error } = await authClient().auth.refreshSession({ refresh_token: refreshToken })
    if (error || !data.session) return null
    return data.session
  } catch {
    return null
  }
}

/** Revoke only this browser's session: other students on the same shared account stay signed in. */
export async function revokeSession(accessToken: string) {
  try {
    await authClient().auth.admin.signOut(accessToken, 'local')
  } catch {
    // Best effort: cookies are cleared regardless.
  }
}

export interface CookieSpec {
  name: string
  value: string
  options: { httpOnly: true; secure: boolean; sameSite: 'lax'; path: '/'; maxAge: number }
}

/** Cookies for a session that must end at `endsAt` (unix seconds). */
export function sessionCookies(session: Pick<Session, 'access_token' | 'refresh_token'>, endsAt: number): CookieSpec[] {
  const maxAge = Math.max(0, Math.floor(endsAt - Date.now() / 1000))
  const options = { httpOnly: true as const, secure: process.env.NODE_ENV === 'production', sameSite: 'lax' as const, path: '/' as const, maxAge }
  return [
    { name: COOKIE.access, value: session.access_token, options },
    { name: COOKIE.refresh, value: session.refresh_token, options },
    { name: COOKIE.expires, value: String(Math.floor(endsAt)), options },
  ]
}

export function clearedCookies(): CookieSpec[] {
  return sessionCookies({ access_token: '', refresh_token: '' }, 0)
}
