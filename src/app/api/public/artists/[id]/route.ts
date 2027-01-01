import { NextResponse } from 'next/server'
import { resolveArtistScope, audiusHandleFromLink, unknownParams } from '@/lib/public-api/artist-identity'

/**
 * Public single-artist lookup — one artist's all-time career record.
 *
 * GET https://wavewarz.info/api/public/artists/:id
 *
 * `:id` can be any of (tried in this order):
 *   1. an artist profile id (UUID)
 *   2. a Solana wallet the artist has battled from
 *   3. an X handle or Audius handle on the artist's profile ("@" optional)
 *   4. an exact artist profile display name, only when exactly one profile has it
 *   5. an Audius handle that appears in a Quick Battle song link
 *      (audius.co/<handle>/<song>) — covers artists with no profile/X handle
 *
 * The record is computed by the same function as the wavewarz.info/artist/:id
 * page (src/lib/artist-stats.ts) — linked wallets, per-battle overrides,
 * per-EVENT Main Event W/L, per-song Quick Battle W/L — so the API and the
 * page can never disagree. For one year, use /battles?artist=…&year=… and
 * /events?artist=…&year=….
 *
 * No auth required — read-only.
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

const r4 = (n: number) => Number(n.toFixed(4))

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: rawId } = await params
    const id = decodeURIComponent(rawId ?? '')
    if (!id.trim() || id.length > 100) {
      return NextResponse.json({ error: 'Invalid artist id' }, { status: 400, headers: corsHeaders() })
    }

    const scope = await resolveArtistScope(id)
    if (!scope.ok) return NextResponse.json(scope.body, { status: scope.status, headers: corsHeaders() })
    const { stats, matchedBy } = scope

    // Audius handles the artist's Quick Battle songs were uploaded from.
    const songAudiusHandles = [...new Set(
      stats.quickBattles.flatMap(b => [
        stats.allWallets.includes(b.artist1_wallet) ? audiusHandleFromLink(b.artist1_music_link) : null,
        stats.allWallets.includes(b.artist2_wallet) ? audiusHandleFromLink(b.artist2_music_link) : null,
      ]).filter((h): h is string => !!h).map(h => h.toLowerCase())
    )]

    const pageId = stats.profileId ?? stats.wallet
    const battles = [
      ...stats.mainEventBattles.map(b => ({ b, type: 'main' as const })),
      ...stats.quickBattles.map(b => ({ b, type: 'quick' as const })),
    ]
      .sort((x, y) => y.b.created_at.localeCompare(x.b.created_at))
      .map(({ b, type }) => ({
        battleId: b.battle_id,
        type,
        createdAt: b.created_at,
        url: `https://wavewarz.info/battles/${b.battle_id}`,
      }))

    const ignored = unknownParams(new URL(request.url).searchParams, [])

    return NextResponse.json({
      updatedAt: new Date().toISOString(),
      matchedBy,
      ...(ignored.length ? { ignoredParams: ignored } : {}),
      artist: {
        profileId: stats.profileId,
        displayName: stats.displayName.trim(),
        // A sub-profile (e.g. "AI LUI") battles from another artist's wallet
        // and has none of its own.
        wallet: stats.allWallets.includes(stats.wallet) ? stats.wallet : null,
        wallets: stats.allWallets,
        twitterHandle: stats.twitterHandle?.replace(/^@/, '') || null,
        audiusHandle: stats.audiusHandle,
        songAudiusHandles,
        profilePictureUrl: stats.pfpUrl,
        url: `https://wavewarz.info/artist/${pageId}`,
      },
      record: {
        wins: stats.wins,
        losses: stats.losses,
        mainEvent: {
          wins: stats.mainWins,
          losses: stats.mainLosses,
          rounds: stats.mainEventBattles.length,
        },
        quickBattle: {
          wins: stats.quickWins,
          losses: stats.quickLosses,
          ties: stats.quickTies,
          noResults: stats.quickNoResults,
          battles: stats.quickBattles.length,
        },
      },
      volumeSol: r4(stats.totalVolumeSol),
      earnings: {
        totalSol: r4(stats.totalEarningsSol),
        tradingFeesSol: r4(stats.tradingFeesSol),
        settlementBonusSol: r4(stats.settlementBonusSol),
      },
      battles,
    }, { headers: corsHeaders() })
  } catch (err) {
    console.error('[api/public/artists/:id] error:', err)
    return NextResponse.json({ error: 'Internal error' }, { status: 500, headers: corsHeaders() })
  }
}
