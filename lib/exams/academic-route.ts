import 'server-only'
import { notFound, redirect } from 'next/navigation'
import { requireSession } from '@/lib/auth/session'
import { isSectionId, portalPath } from '@/lib/auth/sections'
import { getAcademicCatalog, type AcademicCatalog } from './catalog'
import { isLevel, isMode, type ExamMode } from './subjects'

/**
 * Shared guard for every /portal/[section]/[mode]/… page. The URL never grants
 * access: the section always comes from the signed-in session, and a request
 * for another section's page is sent back to the account's own portal.
 */
export async function loadAcademic(section: string, mode: string | null, path: string): Promise<{ catalog: AcademicCatalog; mode: ExamMode }> {
  if (!isSectionId(section)) notFound()
  const session = await requireSession(path)
  if (session.section !== section) redirect(portalPath(session.section))
  if (!isLevel(section) || !isMode(mode)) notFound()
  const catalog = await getAcademicCatalog(section)
  if (!catalog) notFound()
  return { catalog, mode }
}
