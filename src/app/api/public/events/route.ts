import { NextResponse } from 'next/server'
import { getMainEvents } from '@/lib/leaderboards/events'
import { resolveArtistScope, parseTimeWindow, unknownParams, inWindow, type MatchedBy } from '@/lib/public-api/artist-identity'

/**
 * Public Main Events API — grouped, best-of-3-rounds view of Main Events.
 *
 * A Main Event is typically 3 rounds (each its own battle_id) between the
 * same two artists. Each round's winner is decided 2-of-3 (Human Judge + X
 * Poll + SOL/Chart vote); the EVENT winner is whoever wins the majority of
 * rounds. Use /api/public/battles for individual round-level data — this
 * endpoint is for the aggregated event result.
 *
 * GET https://wavewarz.info/api/public/events
 * Query params:
 *   subtype - 'standard' | 'charity' | 'spotlight' | 'prediction' (default: all)
 *   live    - 'true' to return only events with a round currently live
 *   artist  - one artist's events (same lookup as /api/public/artists/:id)
 *   year    - e.g. 2026; or from / to (ISO dates, to exclusive) on the event start
 *   limit   - default 50, max 200
 *   offset  - default 0
 *
 * No auth required — read-only, all fields are already public onchain +
 * admin-entered judging data.
 */

export const dynamic = 'force-dynamic'

function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=30',
  }
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders() })
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const subtype = searchParams.get('subtype')
    const liveOnly = searchParams.get('live') === 'true'
    const limit = Math.min(Math.max(Number(searchParams.get('limit')) || 50, 1), 200)
    const offset = Math.max(Number(searchParams.get('offset')) || 0, 0)

    const tw = parseTimeWindow(searchParams)
    if ('error' in tw) return NextResponse.json({ error: tw.error }, { status: 400, headers: corsHeaders() })
    const artistParam = searchParams.get('artist')?.trim() ?? ''
    let artistBattleIds: Set<number> | null = null
    let artistFilter: { query: string; matchedBy: MatchedBy; profileId: string | null; displayName: string } | null = null
    if (artistParam) {
      const scope = await resolveArtistScope(artistParam)
      if (!scope.ok) return NextResponse.json(scope.body, { status: scope.status, headers: corsHeaders() })
      artistBattleIds = new Set(scope.stats.allBattleIds)
      artistFilter = { query: artistParam, matchedBy: scope.matchedBy, profileId: scope.stats.profileId, displayName: scope.stats.displayName.trim() }
    }
    const ignored = unknownParams(searchParams, ['subtype', 'live', 'artist', 'year', 'from', 'to', 'limit', 'offset'])

    const { events: allEvents } = await getMainEvents()

    let events = allEvents
    if (subtype) events = events.filter(e => e.eventSubtype === subtype)
    if (liveOnly) events = events.filter(e => e.live)
    if (artistBattleIds) events = events.filter(e => e.rounds.some(r => artistBattleIds!.has(r.battleId)))
    if (tw.from || tw.to) events = events.filter(e => inWindow(e.startedAt, tw))
    const total = events.length
    events = events.slice(offset, offset + limit)

    return NextResponse.json({
      updatedAt: new Date().toISOString(),
      filters: { subtype: subtype ?? null, live: liveOnly, artist: artistFilter, from: tw.from, to: tw.to, limit, offset },
      ...(ignored.length ? { ignoredParams: ignored } : {}),
      total,
      count: events.length,
      events,
    }, { headers: corsHeaders() })
  } catch (err) {
    console.error('[api/public/events] error:', err)
    return NextResponse.json({ error: 'Internal error' }, { status: 500, headers: corsHeaders() })
  }
}
