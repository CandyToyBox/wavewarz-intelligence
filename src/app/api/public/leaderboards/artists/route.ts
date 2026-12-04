import { NextResponse } from 'next/server'
import { getArtistLeaderboard } from '@/lib/leaderboards/artists'
import { parseTimeWindow, unknownParams } from '@/lib/public-api/artist-identity'

/**
 * Public artist leaderboard API — same source of truth as
 * wavewarz.info/leaderboards/artists (src/lib/leaderboards/artists.ts).
 *
 * GET https://wavewarz.info/api/public/leaderboards/artists
 * Query params:
 *   limit - default 100, max 500
 *   year  - e.g. 2026, only Main Events in that year; or from / to (ISO dates, to exclusive).
 *           Default all-time.
 *
 * No auth required — read-only, aggregate data only.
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
    const limit = Math.min(Math.max(Number(searchParams.get('limit')) || 100, 1), 500)
    const tw = parseTimeWindow(searchParams)
    if ('error' in tw) return NextResponse.json({ error: tw.error }, { status: 400, headers: corsHeaders() })
    const ignored = unknownParams(searchParams, ['limit', 'year', 'from', 'to'])

    const { rows } = await getArtistLeaderboard({ from: tw.from, to: tw.to })

    return NextResponse.json({
      updatedAt: new Date().toISOString(),
      filters: { from: tw.from, to: tw.to, limit, scope: 'main-events' },
      ...(ignored.length ? { ignoredParams: ignored } : {}),
      count: rows.length,
      // `wallet` is always an on-chain wallet here. A sub-profile (no wallet of
      // its own, e.g. "AI LUI") reports the wallet it battled from, and is
      // identified by profileId.
      artists: rows.slice(0, limit).map(({ battleWallet, ...r }) => ({ ...r, wallet: battleWallet })),
    }, { headers: corsHeaders() })
  } catch (err) {
    console.error('[api/public/leaderboards/artists] error:', err)
    return NextResponse.json({ error: 'Internal error' }, { status: 500, headers: corsHeaders() })
  }
}
