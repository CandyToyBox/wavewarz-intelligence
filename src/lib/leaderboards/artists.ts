import { createClient } from '@/lib/supabase/server'
import { fetchAll } from '@/lib/supabase/fetch-all'
import { getLiveSolPrice, solToUsd } from '@/lib/coingecko'
import { calculateArtistEarnings, getWinnerLoserPools, formatSol } from '@/lib/wavewarz-math'

/**
 * Shared artist-leaderboard computation — used by both the leaderboard page
 * and the public API, so the two can never drift (same lesson as
 * battle-metrics.ts: this used to be computed independently in two places).
 */

const GROUP_WINDOW_MS = 6 * 60 * 60 * 1000 // 6 hours — same as battles feed

type RawBattle = {
  battle_id: number
  created_at: string
  artist1_name: string
  artist1_wallet: string
  artist1_twitter: string | null
  artist2_name: string
  artist2_wallet: string
  artist2_twitter: string | null
  artist1_pool: number
  artist2_pool: number
  total_volume_a: number
  total_volume_b: number
  winner_artist_a: number | null
  event_subtype: string
  status: string
}

export type ArtistLeaderboardRow = {
  wallet: string
  name: string
  wins: number
  losses: number
  draws: number
  totalVolumeSol: string
  totalVolumeUsd: string
  totalEarningsSol: string
  totalEarningsUsd: string
  winRate: number
  battles: number
  pfpUrl: string | null
  twitterHandle: string | null
  /** artist_profiles id when the artist has a profile. */
  profileId: string | null
  /** An on-chain wallet the artist battled from. Same as `wallet` except for a
   *  sub-profile (e.g. "AI LUI"), whose `wallet` is its profile id because it
   *  has no wallet of its own. */
  battleWallet: string
}

/** `from` / `to` (ISO, `to` exclusive) limit which Main Events count; omitted = all-time. */
export async function getArtistLeaderboard(opts: { from?: string | null; to?: string | null } = {}): Promise<{ rows: ArtistLeaderboardRow[] }> {
  const supabase = await createClient()
  const [battlesRes, profilesRes, walletsRes, overridesRes, solPrice] = await Promise.all([
    // fetchAll paginates past the 1000-row cap; .then keeps the {data} shape.
    fetchAll((from, to) => supabase
      .from('battles')
      .select('battle_id,created_at,artist1_name,artist1_wallet,artist1_twitter,artist2_name,artist2_wallet,artist2_twitter,artist1_pool,artist2_pool,total_volume_a,total_volume_b,winner_artist_a,event_subtype,status')
      .eq('is_main_battle', true)
      .eq('is_community_battle', false)
      .eq('is_quick_battle', false)
      .eq('is_test_battle', false)
      .eq('winner_decided', true)
      .range(from, to)).then(data => ({ data })),
    // Note: event_subtype charity/spotlight filtered below (neq excludes NULLs in SQL)
    supabase
      .from('artist_profiles')
      .select('artist_id,primary_wallet,display_name,profile_picture_url,twitter_handle'),
    supabase
      .from('artist_wallets')
      .select('artist_id,wallet_address'),
    // Per-battle profile overrides — splits one wallet's battles across multiple
    // named profiles (e.g. an "AI LUI" sub-profile sharing Lui's real wallet).
    supabase
      .from('battle_artist_overrides')
      .select('battle_id,wallet,artist_id'),
    getLiveSolPrice(),
  ])

  // Filter out charity/spotlight/prediction — done in JS because SQL neq() excludes NULL rows
  const fromMs = opts.from ? Date.parse(opts.from) : null
  const toMs = opts.to ? Date.parse(opts.to) : null
  const battles = ((battlesRes.data ?? []) as RawBattle[]).filter(
    b => b.event_subtype !== 'charity' && b.event_subtype !== 'spotlight' && b.event_subtype !== 'prediction'
  ).filter(b => {
    const t = Date.parse(b.created_at)
    return (fromMs === null || t >= fromMs) && (toMs === null || t < toMs)
  })

  // Build wallet → Twitter handle map from battles (strip @ if present)
  const twitterByWallet = new Map<string, string>()
  for (const b of ((battlesRes.data ?? []) as RawBattle[])) {
    if (b.artist1_wallet && b.artist1_twitter) {
      twitterByWallet.set(b.artist1_wallet, b.artist1_twitter.replace(/^@/, ''))
    }
    if (b.artist2_wallet && b.artist2_twitter) {
      twitterByWallet.set(b.artist2_wallet, b.artist2_twitter.replace(/^@/, ''))
    }
  }

  // Build wallet → canonical profile map (merges multi-wallet artists)
  const profileById = new Map<string, { primaryWallet: string; displayName: string | null; pfpUrl: string | null; twitter: string | null }>(
    (profilesRes.data ?? []).map(p => [p.artist_id, {
      primaryWallet: p.primary_wallet, displayName: p.display_name?.trim() || null, pfpUrl: p.profile_picture_url,
      twitter: (p.twitter_handle as string | null)?.trim().replace(/^@/, '') || null,
    }])
  )
  const walletToProfileId = new Map<string, string>()
  for (const p of profilesRes.data ?? []) {
    if (p.primary_wallet) walletToProfileId.set(p.primary_wallet, p.artist_id)
  }
  for (const w of walletsRes.data ?? []) walletToProfileId.set(w.wallet_address, w.artist_id)

  // battle_id|wallet -> artist_id, checked before the default wallet lookup.
  const overrideMap = new Map<string, string>()
  for (const o of overridesRes.data ?? []) overrideMap.set(`${o.battle_id}|${o.wallet}`, o.artist_id)

  function resolveWallet(battleId: number, wallet: string, fallbackName: string) {
    const overrideId = overrideMap.get(`${battleId}|${wallet}`)
    const ownerId = walletToProfileId.get(wallet)
    const profileId = overrideId ?? ownerId
    if (profileId) {
      const p = profileById.get(profileId)
      // A sub-profile reassigned by override doesn't own the wallet's X handle.
      const viaOverride = !!overrideId && overrideId !== ownerId
      if (p) return {
        key: profileId, profileId, wallet: p.primaryWallet ?? profileId, battleWallet: p.primaryWallet ?? wallet,
        name: p.displayName ?? fallbackName.trim(), pfpUrl: p.pfpUrl,
        twitterHandle: p.twitter ?? (viaOverride ? null : ((p.primaryWallet && twitterByWallet.get(p.primaryWallet)) || twitterByWallet.get(wallet) || null)),
      }
    }
    return { key: wallet, profileId: null, wallet, battleWallet: wallet, name: fallbackName.trim(), pfpUrl: null, twitterHandle: twitterByWallet.get(wallet) ?? null }
  }

  // Build pair key using resolved keys so multi-wallet artists group correctly
  function resolvedPairKey(b: RawBattle): string {
    const r1 = resolveWallet(b.battle_id, b.artist1_wallet, b.artist1_name)
    const r2 = resolveWallet(b.battle_id, b.artist2_wallet, b.artist2_name)
    return [r1.key, r2.key].sort().join('|')
  }

  // ── Group individual rounds into Main Events ──────────────────────────────────
  // Same wallet-pair + 6-hour time window logic as the battles feed page.
  // Rounds sorted oldest → newest so group window checks work correctly.
  const sorted = [...battles].sort(
    (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  )

  const eventGroups: { key: string; battles: RawBattle[]; latestAt: number }[] = []

  for (const b of sorted) {
    const key = resolvedPairKey(b)
    const bTime = new Date(b.created_at).getTime()

    let matched: (typeof eventGroups)[0] | null = null
    for (let i = eventGroups.length - 1; i >= 0; i--) {
      const g = eventGroups[i]
      if (g.key !== key) continue
      const lastTime = new Date(g.battles[g.battles.length - 1].created_at).getTime()
      if (bTime - lastTime <= GROUP_WINDOW_MS) { matched = g; break }
    }

    if (matched) {
      matched.battles.push(b)
      matched.latestAt = Math.max(matched.latestAt, bTime)
    } else {
      eventGroups.push({ key, battles: [b], latestAt: bTime })
    }
  }

  // ── Determine event winner and accumulate per-artist stats ────────────────────
  // For each event: count rounds won by each artist, majority wins the event.
  // Volume + earnings are accumulated from every round regardless of tie.
  const map = new Map<string, {
    wallet: string; battleWallet: string; profileId: string | null; name: string; events: number; wins: number; losses: number
    totalVolume: number; totalEarnings: number; winRate: number
    pfpUrl: string | null; twitterHandle: string | null
  }>()

  for (const group of eventGroups) {
    const firstBattle = group.battles[0]
    const r1 = resolveWallet(firstBattle.battle_id, firstBattle.artist1_wallet, firstBattle.artist1_name)
    const r2 = resolveWallet(firstBattle.battle_id, firstBattle.artist2_wallet, firstBattle.artist2_name)

    let r1RoundWins = 0, r2RoundWins = 0
    let r1Volume = 0, r2Volume = 0
    let r1Earnings = 0, r2Earnings = 0

    for (const b of group.battles) {
      // Determine which canonical artist maps to artist1 in this specific round
      const bR1 = resolveWallet(b.battle_id, b.artist1_wallet, b.artist1_name)
      const r1IsArtist1 = bR1.key === r1.key

      const aWon = (b.winner_artist_a ?? 0) >= 1
      const r1Won = r1IsArtist1 ? aWon : !aWon

      const p1 = b.artist1_pool ?? 0
      const p2 = b.artist2_pool ?? 0
      const { loserPool } = getWinnerLoserPools(p1, p2, aWon)

      const vol_r1 = r1IsArtist1 ? (b.total_volume_a ?? 0) : (b.total_volume_b ?? 0)
      const vol_r2 = r1IsArtist1 ? (b.total_volume_b ?? 0) : (b.total_volume_a ?? 0)

      r1Volume += vol_r1
      r2Volume += vol_r2

      const e1 = calculateArtistEarnings(vol_r1, loserPool, r1Won)
      const e2 = calculateArtistEarnings(vol_r2, loserPool, !r1Won)
      r1Earnings += e1.tradingFees + e1.settlementBonus
      r2Earnings += e2.tradingFees + e2.settlementBonus

      if (r1Won) r1RoundWins++; else r2RoundWins++
    }

    const r1WonEvent = r1RoundWins > r2RoundWins
    const r2WonEvent = r2RoundWins > r1RoundWins
    // If r1RoundWins === r2RoundWins the event is a draw — events++ but no W/L

    const ex1 = map.get(r1.key) ?? {
      wallet: r1.wallet, battleWallet: r1.battleWallet, profileId: r1.profileId, name: r1.name, events: 0, wins: 0, losses: 0,
      totalVolume: 0, totalEarnings: 0, winRate: 0, pfpUrl: r1.pfpUrl, twitterHandle: r1.twitterHandle,
    }
    ex1.events++
    ex1.totalVolume += r1Volume
    ex1.totalEarnings += r1Earnings
    if (r1WonEvent) ex1.wins++
    else if (r2WonEvent) ex1.losses++
    map.set(r1.key, ex1)

    const ex2 = map.get(r2.key) ?? {
      wallet: r2.wallet, battleWallet: r2.battleWallet, profileId: r2.profileId, name: r2.name, events: 0, wins: 0, losses: 0,
      totalVolume: 0, totalEarnings: 0, winRate: 0, pfpUrl: r2.pfpUrl, twitterHandle: r2.twitterHandle,
    }
    ex2.events++
    ex2.totalVolume += r2Volume
    ex2.totalEarnings += r2Earnings
    if (r2WonEvent) ex2.wins++
    else if (r1WonEvent) ex2.losses++
    map.set(r2.key, ex2)
  }

  const rows = Array.from(map.values())
    .map(r => ({
      ...r,
      draws: r.events - r.wins - r.losses,
      // Win rate only among decided events (excludes ties)
      winRate: (r.wins + r.losses) > 0 ? Math.round(r.wins / (r.wins + r.losses) * 100) : 0,
    }))
    .sort((a, b) => b.wins - a.wins || b.totalVolume - a.totalVolume)

  const clientRows: ArtistLeaderboardRow[] = rows.map(r => ({
    wallet: r.wallet,
    name: r.name,
    wins: r.wins,
    losses: r.losses,
    draws: r.draws,
    totalVolumeSol: formatSol(r.totalVolume),
    totalVolumeUsd: solToUsd(r.totalVolume, solPrice),
    totalEarningsSol: formatSol(r.totalEarnings),
    totalEarningsUsd: solToUsd(r.totalEarnings, solPrice),
    winRate: r.winRate,
    battles: r.events,
    pfpUrl: r.pfpUrl,
    twitterHandle: r.twitterHandle,
    profileId: r.profileId,
    battleWallet: r.battleWallet,
  }))

  return { rows: clientRows }
}
