import { NextResponse } from 'next/server'
import { getSession } from '@/lib/auth/session'
import { SLUG_RE } from '@/lib/exams/data'
import { SIGNED_URL_SECONDS, signedPaperUrl } from '@/lib/exams/papers'
import { isLevel } from '@/lib/exams/subjects'

const noStore = { 'Cache-Control': 'private, no-store' }

/**
 * GET /paper/<slug>/file → { url } — a signed URL (valid SIGNED_URL_SECONDS) for
 * one question paper. The level always comes from the verified session, so an
 * account can only ever receive its own section's papers; anything else is 404.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Your session has expired. Please log in again.' }, { status: 401, headers: noStore })
  const { slug } = await params
  if (!isLevel(session.section) || typeof slug !== 'string' || slug.length > 120 || !SLUG_RE.test(slug)) {
    return NextResponse.json({ error: 'Not found.' }, { status: 404, headers: noStore })
  }
  const url = await signedPaperUrl(session.section, slug)
  if (!url) return NextResponse.json({ error: 'Not found.' }, { status: 404, headers: noStore })
  return NextResponse.json({ url, expiresIn: SIGNED_URL_SECONDS }, { headers: noStore })
}
