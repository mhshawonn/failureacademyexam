import 'server-only'
import { createHash } from 'node:crypto'
import { headers } from 'next/headers'
import { getServerSupabase } from '@/lib/supabase/admin'

/**
 * Fixed-window rate limiting for server actions.
 *
 * Primary store: Postgres (public.rate_limits via security-definer RPCs, callable
 * only by the service role), so limits hold across every serverless instance.
 * If those functions are not installed yet, it falls back to a per-instance
 * in-memory window: weaker, but never fails open entirely.
 *
 * Keys are SHA-256 hashes: raw IP addresses are never stored.
 */

export interface Limit {
  /** Scope name, e.g. "login-ip". */
  scope: string
  windowSeconds: number
  max: number
}

export const LIMITS = {
  /** Failed sign-ins per client IP (schools share IPs, so this counts failures only). */
  loginFailuresPerIp: { scope: 'login-fail-ip', windowSeconds: 15 * 60, max: 20 },
  /** Failed sign-ins per IP for one account: the brute-force guard. */
  loginFailuresPerIpAccount: { scope: 'login-fail-ip-acct', windowSeconds: 15 * 60, max: 8 },
  /** Exam submissions per section account + IP (a whole class may submit together when time ends). */
  submissions: { scope: 'submit', windowSeconds: 60, max: 120 },
} satisfies Record<string, Limit>

/** Client IP as set by the hosting edge (Vercel overwrites x-forwarded-for / x-real-ip). */
export async function clientIp(): Promise<string> {
  const h = await headers()
  return h.get('x-real-ip')?.trim() || h.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'
}

const hashKey = (limit: Limit, parts: string[]) => createHash('sha256').update(`${limit.scope}:${parts.join(':')}`).digest('hex')

const memory = new Map<string, { start: number; hits: number }>()
function memoryCount(key: string, windowSeconds: number, increment: boolean): number {
  const now = Date.now()
  let e = memory.get(key)
  if (!e || now - e.start > windowSeconds * 1000) e = { start: now, hits: 0 }
  if (increment) e.hits++
  memory.set(key, e)
  if (memory.size > 5000) for (const [k, v] of memory) if (now - v.start > 3600_000) memory.delete(k)
  return e.hits
}

let dbAvailable = true

async function count(limit: Limit, parts: string[], increment: boolean): Promise<number> {
  const key = hashKey(limit, parts)
  if (dbAvailable) {
    try {
      const { data, error } = await getServerSupabase().rpc(increment ? 'rate_limit_hit' : 'rate_limit_peek', {
        p_key: key,
        p_window_seconds: limit.windowSeconds,
      })
      if (!error && typeof data === 'number') return data
      // PGRST202: function not found (migration not run yet) → use memory from now on.
      if (error?.code === 'PGRST202') dbAvailable = false
    } catch {
      // Network hiccup: fall through to memory for this call.
    }
  }
  return memoryCount(key, limit.windowSeconds, increment)
}

/** True when the caller is already over the limit (does not count a hit). */
export async function isLimited(limit: Limit, ...parts: string[]): Promise<boolean> {
  return (await count(limit, parts, false)) >= limit.max
}

/** Count one hit; true when this hit exceeds the limit. */
export async function hitLimit(limit: Limit, ...parts: string[]): Promise<boolean> {
  return (await count(limit, parts, true)) > limit.max
}
