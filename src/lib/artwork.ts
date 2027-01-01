/**
 * Album art that does not disappear.
 *
 * Audius keeps every cover on many independently run servers and hands out a
 * link to just one of them. We save that link, and when that one server goes
 * down the cover goes blank for good. On 2026-12-31, 186 of 1,113 saved covers
 * (17%) pointed at a server that was down.
 *
 * The path after the host (/content/<id>/480x480.jpg) is the same on every
 * server, so a cover can be asked for anywhere. These two answered for all
 * 1,113 on that date. The saved link stays as the last resort.
 */
const ART_HOSTS = ['creatornode.audius.co', 'v.monophonic.digital']

function contentPath(url: string): string | null {
  try {
    const u = new URL(url)
    return u.pathname.startsWith('/content/') ? u.pathname : null
  } catch { return null }
}

/** Every address to try for one cover, best first. */
export function artSources(url: string | null | undefined): string[] {
  if (!url) return []
  const path = contentPath(url)
  if (!path) return [url]
  return [...new Set([...ART_HOSTS.map(h => `https://${h}${path}`), url])]
}

/** The single best address, for places that take one URL (API, share cards). */
export function stableArtUrl(url: string | null | undefined): string | null {
  return artSources(url)[0] ?? null
}
