'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { portalPath, sectionForUsername, SECTIONS } from '@/lib/auth/sections'
import { clientIp, hitLimit, isLimited, LIMITS } from '@/lib/security/rate-limit'
import { accountEmail, authClient, clearedCookies, COOKIE, revokeSession, SESSION_MAX_AGE_SECONDS, sessionCookies } from '@/lib/auth/supabase-auth'

export type LoginState = {
  error?: string
  fieldErrors?: { username?: string; password?: string }
  username?: string
} | undefined

/** Only same-site paths inside the signed-in section are allowed as post-login targets. */
function safeNext(next: unknown, section: keyof typeof SECTIONS): string {
  if (typeof next !== 'string' || !next.startsWith('/') || next.startsWith('//') || next.includes('\\')) return portalPath(section)
  if (next.startsWith('/exam/') || next === portalPath(section) || next.startsWith(`${portalPath(section)}/`)) return next
  return portalPath(section)
}

export async function login(_prev: LoginState, form: FormData): Promise<LoginState> {
  const username = String(form.get('username') ?? '').trim().slice(0, 64)
  const password = String(form.get('password') ?? '').slice(0, 256)

  const fieldErrors: NonNullable<LoginState>['fieldErrors'] = {}
  if (!username) fieldErrors.username = 'Enter your username.'
  if (!password) fieldErrors.password = 'Enter your password.'
  if (fieldErrors.username || fieldErrors.password) return { fieldErrors, username }

  const ip = await clientIp()
  const tooMany = { error: 'Too many failed sign-in attempts. Please wait 15 minutes and try again.', username }
  if (await isLimited(LIMITS.loginFailuresPerIp, ip)) return tooMany

  const section = sectionForUsername(username)
  if (!section) {
    await hitLimit(LIMITS.loginFailuresPerIp, ip)
    return { fieldErrors: { username: 'We could not find an account with that username.' }, username }
  }
  if (await isLimited(LIMITS.loginFailuresPerIpAccount, ip, section)) return tooMany

  let result
  try {
    result = await authClient().auth.signInWithPassword({ email: accountEmail(section), password })
  } catch {
    return { error: 'The sign-in service is not responding. Please try again in a moment.', username }
  }
  const { data, error } = result
  if (error || !data.session) {
    if (error?.status === 429) return { error: 'Too many sign-in attempts. Please wait a few minutes and try again.', username }
    if (error?.code === 'invalid_credentials' || error?.status === 400) {
      await Promise.all([hitLimit(LIMITS.loginFailuresPerIp, ip), hitLimit(LIMITS.loginFailuresPerIpAccount, ip, section)])
      return { fieldErrors: { password: 'Incorrect password.' }, username }
    }
    return { error: 'We could not sign you in right now. Please try again.', username }
  }

  // The section always comes from trusted app_metadata, never from the form.
  if (data.user.app_metadata?.section !== section) {
    await revokeSession(data.session.access_token)
    return { error: 'This account is not set up correctly. Please contact Failure Academy.', username }
  }

  const jar = await cookies()
  const endsAt = Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SECONDS
  for (const c of sessionCookies(data.session, endsAt)) jar.set(c.name, c.value, c.options)
  redirect(safeNext(form.get('next'), section))
}

export async function logout(): Promise<void> {
  const jar = await cookies()
  const token = jar.get(COOKIE.access)?.value
  if (token) await revokeSession(token)
  for (const c of clearedCookies()) jar.set(c.name, c.value, c.options)
  redirect('/')
}
