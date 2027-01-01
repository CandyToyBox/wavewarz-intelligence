import { NextResponse } from 'next/server'
import { stableArtUrl } from '@/lib/artwork'
import { quickOutcome } from '@/lib/quick-battle-outcome'
import { createClient } from '@/lib/supabase/server'
import { isBattleLive } from '@/lib/battle-metrics'
import { canonicalSongKey } from '@/lib/song-identity'
import { mainEventFactorSources } from '@/lib/public-api/factor-sources'
import {
  loadProfileIndex, sideIdentity, resolveArtistScope, parseTimeWindow, unknownParams, SOLANA_WALLET,
  type ProfileIndex, type MatchedBy,
} from '@/lib/public-api/artist-identity'

/**
 * Public battles list API — flat, paginated feed of every battle.
 *
 * GET https://wavewarz.info/api/public/battles
 * Query params:
 *   type   - 'main' | 'quick' | 'community' (default: all types)
 *   live   - 'true' to return only the currently live battle
 *   operator - an operator id (see /api/public/operators), only that arena's battles
 *   artist - one artist's battles: profile id, wallet, X/Audius handle or profile
 *            name (same lookup as /api/public/artists/:id, linked wallets included)
 *   wallet - battles where this exact wallet is on either side
 *   year   - e.g. 2026; or from / to (ISO dates, to exclusive)
 *   limit  - default 50, max 200
 *   offset - default 0
 *
 * No auth required — read-only, all fields are already public onchain data.
 */

export const dynamic = 'force-dynamic'

function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=15',
  }
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders() })
}

const SELECT = 'battle_id,artist1_name,artist2_name,artist1_wallet,artist2_wallet,artist1_twitter,artist2_twitter,artist1_music_link,artist2_music_link,artist1_pool,artist2_pool,total_volume_a,total_volume_b,winner_decided,winner_artist_a,is_quick_battle,is_main_battle,is_community_battle,battle_duration,created_at,image_url,poll_winner,poll_votes_a,poll_votes_b,dj_wavy_winner,dj_wavy_reasoning,main_event_human_judge,main_event_x_poll_winner,main_event_sol_vote_winner,main_event_judged_at,main_event_factor_sources,main_event_x_poll_url,main_event_x_poll_votes_a,main_event_x_poll_votes_b,operator_id,operator_basis,launcher_wallet'

type Row = {
  battle_id: number
  artist1_name: string | null
  artist2_name: string | null
  artist1_wallet: string | null
  artist2_wallet: string | null
  artist1_twitter: string | null
  artist2_twitter: string | null
  artist1_music_link: string | null
  artist2_music_link: string | null
  artist1_pool: number | null
  artist2_pool: number | null
  total_volume_a: number | null
  total_volume_b: number | null
  winner_decided: boolean | null
  winner_artist_a: number | null
  is_quick_battle: boolean | null
  is_main_battle: boolean | null
  is_community_battle: boolean | null
  battle_duration: number | null
  created_at: string
  image_url: string | null
  poll_winner: string | null
  poll_votes_a: number | null
  poll_votes_b: number | null
  operator_id: string | null
  operator_basis: string | null
  launcher_wallet: string | null
  dj_wavy_winner: string | null
  dj_wavy_reasoning: string | null
  main_event_human_judge: string | null
  main_event_x_poll_winner: string | null
  main_event_sol_vote_winner: string | null
  main_event_judged_at: string | null
  main_event_factor_sources: Record<string, unknown> | null
  main_event_x_poll_url: string | null
  main_event_x_poll_votes_a: number | null
  main_event_x_poll_votes_b: number | null
}

// Normalizes a stored factor value ("A"/"B", "artist_a"/"artist_b", "TIE", or
// an artist name) to the public API's existing artist1/artist2 convention.
function normalizeFactorSide(raw: string | null, artist1Name: string | null): 'artist1' | 'artist2' | null {
  if (!raw) return null
  const upper = raw.trim().toUpperCase()
  if (upper === 'TIE') return null
  if (upper === 'A' || upper === 'ARTIST_A') return 'artist1'
  if (upper === 'B' || upper === 'ARTIST_B') return 'artist2'
  if (artist1Name && raw.trim().toLowerCase() === artist1Name.trim().toLowerCase()) return 'artist1'
  return null
}

type ArtUrlByKey = Map<string, string | null>

function resolveArtist(
  battleId: number, wallet: string | null, name: string | null, twitter: string | null, musicLink: string | null,
  profiles: ProfileIndex, artByKey: ArtUrlByKey,
) {
  const songKey = musicLink ? canonicalSongKey(musicLink, name) : null
  return {
    name: name?.trim() || null,
    wallet,
    musicLink,
    ...sideIdentity(profiles.forSide(battleId, wallet), twitter, musicLink),
    albumArtUrl: songKey ? (artByKey.get(songKey) ?? null) : null,
  }
}

function toPublicBattle(
  b: Row, now: number, profiles: ProfileIndex, artByKey: ArtUrlByKey,
) {
  const round = (n: number) => Math.round(n * 10000) / 10000
  const type = b.is_quick_battle ? 'quick' : b.is_community_battle ? 'community' : 'main'
  const live = isBattleLive(b, now)
  const winnerSide = b.winner_decided && b.winner_artist_a !== null
    ? (Number(b.winner_artist_a) >= 0.5 ? 'artist1' : 'artist2')
    : null

  const a1 = resolveArtist(b.battle_id, b.artist1_wallet, b.artist1_name, b.artist1_twitter, b.artist1_music_link, profiles, artByKey)
  const a2 = resolveArtist(b.battle_id, b.artist2_wallet, b.artist2_name, b.artist2_twitter, b.artist2_music_link, profiles, artByKey)

  const factors = type === 'quick'
    ? {
        pollWinner: normalizeFactorSide(b.poll_winner, b.artist1_name),
        pollVotesArtist1: b.poll_votes_a,
        pollVotesArtist2: b.poll_votes_b,
        djWavyWinner: normalizeFactorSide(b.dj_wavy_winner, b.artist1_name),
        djWavyReasoning: b.dj_wavy_reasoning,
      }
    : {
        humanJudgeWinner: normalizeFactorSide(b.main_event_human_judge, b.artist1_name),
        xPollWinner: normalizeFactorSide(b.main_event_x_poll_winner, b.artist1_name),
        solVoteWinner: normalizeFactorSide(b.main_event_sol_vote_winner, b.artist1_name),
        judgedAt: b.main_event_judged_at,
        factorSources: mainEventFactorSources(b),
        xPollUrl: b.main_event_x_poll_url,
        xPollVotesArtist1: b.main_event_x_poll_votes_a,
        xPollVotesArtist2: b.main_event_x_poll_votes_b,
      }

  return {
    battleId: b.battle_id,
    type,
    live,
    winnerDecided: !!b.winner_decided,
    winnerSide,
    // Quick Battle that ended with nobody at 2 of 3. winnerSide is null for these.
    tie: type === 'quick' && quickOutcome(b) === 'tie',
    artist1: { ...a1, poolSol: round(b.artist1_pool ?? 0), volumeSol: round(b.total_volume_a ?? 0) },
    artist2: { ...a2, poolSol: round(b.artist2_pool ?? 0), volumeSol: round(b.total_volume_b ?? 0) },
    factors,
    imageUrl: b.image_url,
    createdAt: b.created_at,
    endsAt: new Date(new Date(b.created_at).getTime() + (b.battle_duration ?? 0) * 1000).toISOString(),
    url: `https://wavewarz.info/battles/${b.battle_id}`,
    // Which arena ran the battle, resolved from the chain's own fee wallet and launcher
    // against the shared operator registry. null = unattributed (kept honest, never guessed).
    operatorId: b.operator_id,
    operatorAttributionBasis: b.operator_basis,
    launcherWallet: b.launcher_wallet,
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const type = searchParams.get('type')
    const liveOnly = searchParams.get('live') === 'true'
    const operator = searchParams.get('operator') ?? ''
    if (operator && !/^[a-z0-9_-]{1,64}$/i.test(operator)) {
      return NextResponse.json({ error: 'operator must be an operator id from /api/public/operators' }, { status: 400, headers: corsHeaders() })
    }
    const limit = Math.min(Math.max(Number(searchParams.get('limit')) || 50, 1), 200)
    const offset = Math.max(Number(searchParams.get('offset')) || 0, 0)

    const tw = parseTimeWindow(searchParams)
    if ('error' in tw) return NextResponse.json({ error: tw.error }, { status: 400, headers: corsHeaders() })
    const wallet = searchParams.get('wallet')?.trim() ?? ''
    if (wallet && !SOLANA_WALLET.test(wallet)) {
      return NextResponse.json({ error: 'wallet must be a Solana address' }, { status: 400, headers: corsHeaders() })
    }
    const artistParam = searchParams.get('artist')?.trim() ?? ''
    let artistIds: number[] | null = null
    let artistFilter: { query: string; matchedBy: MatchedBy; profileId: string | null; displayName: string } | null = null
    if (artistParam) {
      const scope = await resolveArtistScope(artistParam)
      if (!scope.ok) return NextResponse.json(scope.body, { status: scope.status, headers: corsHeaders() })
      artistIds = scope.stats.allBattleIds
      artistFilter = { query: artistParam, matchedBy: scope.matchedBy, profileId: scope.stats.profileId, displayName: scope.stats.displayName.trim() }
    }
    const ignored = unknownParams(searchParams, ['type', 'live', 'operator', 'artist', 'wallet', 'year', 'from', 'to', 'limit', 'offset'])

    const supabase = await createClient()
    let query = supabase
      .from('battles')
      .select(SELECT)
      .eq('is_test_battle', false)
      .order('created_at', { ascending: false })

    if (type === 'main') query = query.eq('is_main_battle', true)
    else if (type === 'quick') query = query.eq('is_quick_battle', true)
    else if (type === 'community') query = query.eq('is_community_battle', true)
    if (operator) query = query.eq('operator_id', operator)
    if (wallet) query = query.or(`artist1_wallet.eq.${wallet},artist2_wallet.eq.${wallet}`)
    if (artistIds) query = query.in('battle_id', artistIds.length ? artistIds : [-1])
    if (tw.from) query = query.gte('created_at', tw.from)
    if (tw.to) query = query.lt('created_at', tw.to)

    // Live battles are rare (WaveWarz runs one at a time) and recent, so pull
    // a bounded recent tw rather than paginating past the 1000-row cap.
    if (liveOnly) query = query.limit(50)
    else query = query.range(offset, offset + limit - 1)

    const { data, error } = await query
    if (error) throw error

    const rows = (data ?? []) as Row[]

    // Batch-resolve artist profiles (primary + linked wallets + overrides) and Quick Battle album art
    // in two extra queries rather than N+1 per battle.
    const songKeys = Array.from(new Set(
      rows.flatMap(b => [
        b.artist1_music_link ? canonicalSongKey(b.artist1_music_link, b.artist1_name) : null,
        b.artist2_music_link ? canonicalSongKey(b.artist2_music_link, b.artist2_name) : null,
      ]).filter((k): k is string => !!k)
    ))

    const [profiles, registryRes] = await Promise.all([
      loadProfileIndex(rows.map(b => b.battle_id)),
      songKeys.length
        ? supabase.from('song_registry').select('permalink_key,artwork_url').in('permalink_key', songKeys)
        : Promise.resolve({ data: [] }),
    ])

    const artByKey: ArtUrlByKey = new Map(
      (registryRes.data ?? []).map((r: { permalink_key: string; artwork_url: string | null }) => [r.permalink_key, stableArtUrl(r.artwork_url)])
    )

    const now = Date.now()
    let battles = rows.map(b => toPublicBattle(b, now, profiles, artByKey))
    if (liveOnly) battles = battles.filter(b => b.live).slice(0, 1)

    return NextResponse.json({
      updatedAt: new Date().toISOString(),
      filters: {
        type: type ?? null, live: liveOnly, operator: operator || null, wallet: wallet || null,
        artist: artistFilter, from: tw.from, to: tw.to, limit, offset,
      },
      ...(ignored.length ? { ignoredParams: ignored } : {}),
      count: battles.length,
      battles,
    }, { headers: corsHeaders() })
  } catch (err) {
    console.error('[api/public/battles] error:', err)
    return NextResponse.json({ error: 'Internal error' }, { status: 500, headers: corsHeaders() })
  }
}
