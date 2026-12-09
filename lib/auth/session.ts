import 'server-only'
import { cache } from 'react'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { COOKIE, verifyAccessToken, type SessionUser } from './supabase-auth'

/**
 * The authoritative session check (data access layer). Every protected page,
 * server action and data read calls this: the proxy only does optimistic
 * redirects and token refresh. Memoised per request.
 */
export const getSession = cache(async (): Promise<SessionUser | null> => {
  const jar = await cookies()
  const token = jar.get(COOKIE.access)?.value
  const endsAt = Number(jar.get(COOKIE.expires)?.value)
  if (!token || !endsAt || endsAt * 1000 <= Date.now()) return null
  return verifyAccessToken(token)
})

/** For pages: no valid session → login page (remembering where to return). */
export async function requireSession(returnTo?: string): Promise<SessionUser> {
  const session = await getSession()
  if (session) return session
  const hadCookie = Boolean((await cookies()).get(COOKIE.refresh)?.value)
  const qs = new URLSearchParams()
  if (returnTo) qs.set('next', returnTo)
  if (hadCookie) qs.set('reason', 'expired')
  redirect(`/login${qs.size ? `?${qs}` : ''}`)
}
