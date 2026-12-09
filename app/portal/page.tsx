import { redirect } from 'next/navigation'
import { requireSession } from '@/lib/auth/session'
import { portalPath } from '@/lib/auth/sections'

export const dynamic = 'force-dynamic'

/** /portal → the signed-in account's own section portal. */
export default async function PortalIndex() {
  const session = await requireSession()
  redirect(portalPath(session.section))
}
