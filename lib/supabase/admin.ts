import 'server-only'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

let client: SupabaseClient | null = null

/**
 * Server-only client. Question rows (including answer keys) are not readable by
 * the public anon role, so reads go through the service role on the server and
 * only sanitized payloads are sent to the browser.
 */
export function getServerSupabase(): SupabaseClient {
  if (client) return client
  const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY
  if (!url || !key) throw new Error('Supabase is not configured: set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.')
  client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
  return client
}
