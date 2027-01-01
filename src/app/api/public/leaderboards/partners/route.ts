import { NextResponse } from 'next/server'
import { getPartnerLeaderboard } from '@/lib/leaderboards/partners'

/**
 * Public partner arena leaderboard: same source of truth as
 * wavewarz.info/leaderboards/partners (src/lib/leaderboards/partners.ts).
 *
 * GET https://wavewarz.info/api/public/leaderboards/partners
 * Query params: limit (battles returned, default 100, max 500)
 *
 * Arenas other than WaveWarZ itself, ranked by battles, then SOL claimed by traders.
 * `listingMode` says where an arena's battles are kept: `main` (in the main
 * index, so also in /battles and /stats), `partner` (pulled from chain into a
 * separate list, never counted in any WaveWarZ figure), `off` (nothing listed).
 * `claimedByTradersSol` is the settlement amount read from each battle account
 * on chain: the SOL traders take back when they claim, not artist earnings.
 * `paidOutSol` is the same value under its old name. `volumeSol` and
 * `artistFeesSol` come from parsed trades and are null where not known.
 *
 * No auth required, read-only.
 */

export const dynamic = 'force-dynamic'

function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=60',
  }
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders() })
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const limit = Math.min(Math.max(Number(searchParams.get('limit')) || 100, 1), 500)
    const { arenas, battles } = await getPartnerLeaderboard()
    return NextResponse.json({
      updatedAt: new Date().toISOString(),
      count: arenas.length,
      arenas,
      battleCount: battles.length,
      battles: battles.slice(0, limit),
      note: 'listingMode main: battles are in the main index and in /stats. partner: kept in a separate list, never counted in WaveWarZ figures. claimedByTradersSol is read from each battle account on chain: the SOL traders take back when they claim, not what artists earn (paidOutSol is the same value under its old name). volumeSol and artistFeesSol come from parsed trades and are null where they are not known; a pool balance is never used as volume. noTrades is true for a battle with no trades, null when not known. medianBattleSol and biggestBattle count only battles with trades.',
    }, { headers: corsHeaders() })
  } catch (err) {
    console.error('[api/public/leaderboards/partners] error:', err)
    return NextResponse.json({ error: 'Internal error' }, { status: 500, headers: corsHeaders() })
  }
}
