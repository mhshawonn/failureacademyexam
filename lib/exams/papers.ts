import 'server-only'
import { unstable_cache } from 'next/cache'
import { getServerSupabase } from '@/lib/supabase/admin'
import type { Level } from './subjects'
import { PAPERS_BUCKET, SIGNED_URL_SECONDS, manifestPath, type PaperManifest, type PaperMeta } from './paper-manifest'

export { PAPERS_BUCKET, SIGNED_URL_SECONDS, manifestPath, type PaperManifest, type PaperMeta } from './paper-manifest'

async function readManifest(level: Level): Promise<PaperManifest> {
  const { data, error } = await getServerSupabase().storage.from(PAPERS_BUCKET).download(manifestPath(level))
  if (error || !data) return { version: 1, papers: [] } // no bucket or no papers yet
  try {
    const json = JSON.parse(await data.text()) as PaperManifest
    return Array.isArray(json.papers) ? json : { version: 1, papers: [] }
  } catch {
    return { version: 1, papers: [] }
  }
}

/** Published papers of one level. Cached briefly: papers change only on import. */
export const getPublishedPapers = unstable_cache(
  async (level: Level): Promise<Omit<PaperMeta, 'file' | 'sha256'>[]> => {
    const m = await readManifest(level)
    // Strip storage internals: the browser never learns object paths.
    return m.papers.filter((p) => p.published && p.level === level).map(({ file: _f, sha256: _s, ...rest }) => rest)
  },
  ['published-papers-v1'],
  { revalidate: 60 },
)

/** A short-lived signed URL for one published paper of the caller's level, or null. */
export async function signedPaperUrl(level: Level, slug: string): Promise<string | null> {
  const m = await readManifest(level)
  const paper = m.papers.find((p) => p.slug === slug && p.published && p.level === level)
  if (!paper) return null
  const { data, error } = await getServerSupabase().storage.from(PAPERS_BUCKET).createSignedUrl(paper.file, SIGNED_URL_SECONDS)
  if (error || !data?.signedUrl) return null
  return data.signedUrl
}
