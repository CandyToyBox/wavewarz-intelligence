import { createClient } from '@/lib/supabase/server'
import { fetchAll } from '@/lib/supabase/fetch-all'
import { isBattleLive } from '@/lib/battle-metrics'
import { mainEventFactorSources, type FactorSources } from '@/lib/public-api/factor-sources'

/**
 * Main Event grouping — a Main Event is typically 3 rounds (battle_id each)
 * between the same two artists within a short window. Each round's winner is
 * decided 2-of-3 (Human Judge + X Poll + SOL/Chart vote, entered via the
 * admin judging panel — see winner_decided/winner_artist_a). The EVENT
 * winner is best-of-3 rounds: whoever wins the majority of rounds.
 *
 * Same grouping logic as src/lib/leaderboards/artists.ts (wallet-pair + 6hr
 * window), kept in its own file because this returns full round detail per
 * event rather than per-artist aggregate totals.
 */

const GROUP_WINDOW_MS = 6 * 60 * 60 * 1000 // 6 hours — same as artists.ts / battles feed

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
  battle_duration: number | null
  image_url: string | null
  main_event_human_judge: string | null
  main_event_x_poll_winner: string | null
  main_event_sol_vote_winner: string | null
  main_event_judged_at: string | null
  main_event_factor_sources: Record<string, unknown> | null
  main_event_x_poll_url: string | null
  main_event_x_poll_votes_a: number | null
  main_event_x_poll_votes_b: number | null
}

export type EventRound = {
  battleId: number
  roundNumber: number
  winnerSide: 'artist1' | 'artist2'
  artist1PoolSol: number
  artist2PoolSol: number
  artist1VolumeSol: number
  artist2VolumeSol: number
  createdAt: string
  endsAt: string
  live: boolean
  url: string
  humanJudgeWinner: 'artist1' | 'artist2' | null
  xPollWinner: 'artist1' | 'artist2' | null
  solVoteWinner: 'artist1' | 'artist2' | null
  judgedAt: string | null
  /**
   * Every round here is judged: winnerSide is the decided result. This is
   * true only when the judging panel saved which way the human judge, X poll
   * and SOL vote each went (most rounds from 2026-07-22 on). Earlier rounds
   * saved just the final result; their factors were rebuilt where public
   * records allow, and factorSources says where each one came from.
   */
  breakdownRecorded: boolean
  factorSources: FactorSources
  xPollUrl: string | null
  xPollVotesArtist1: number | null
  xPollVotesArtist2: number | null
}

type EventArtist = { name: string; wallet: string; profileId: string | null; profilePictureUrl: string | null; twitterHandle: string | null }

export type MainEvent = {
  eventId: string
  eventSubtype: string
  live: boolean
  artist1: EventArtist
  artist2: EventArtist
  roundsWon: { artist1: number; artist2: number }
  winnerSide: 'artist1' | 'artist2' | null
  /** true when the event is over and both artists won the same number of rounds. */
  tie: boolean
  totalVolumeSol: number
  imageUrl: string | null
  startedAt: string
  endsAt: string
  rounds: EventRound[]
}

export async function getMainEvents(): Promise<{ events: MainEvent[] }> {
  const supabase = await createClient()
  const [battlesRes, profilesRes, walletsRes, overridesRes] = await Promise.all([
    fetchAll<RawBattle>((from, to) => supabase
      .from('battles')
      .select('battle_id,created_at,artist1_name,artist1_wallet,artist1_twitter,artist2_name,artist2_wallet,artist2_twitter,artist1_pool,artist2_pool,total_volume_a,total_volume_b,winner_artist_a,event_subtype,battle_duration,image_url,main_event_human_judge,main_event_x_poll_winner,main_event_sol_vote_winner,main_event_judged_at,main_event_factor_sources,main_event_x_poll_url,main_event_x_poll_votes_a,main_event_x_poll_votes_b')
      .eq('is_main_battle', true)
      .eq('is_community_battle', false)
      .eq('is_quick_battle', false)
      .eq('is_test_battle', false)
      .eq('winner_decided', true)
      .range(from, to)),
    supabase.from('artist_profiles').select('artist_id,primary_wallet,display_name,profile_picture_url,twitter_handle'),
    supabase.from('artist_wallets').select('artist_id,wallet_address'),
    supabase.from('battle_artist_overrides').select('battle_id,wallet,artist_id'),
  ])

  const battles = battlesRes

  const profileById = new Map(
    (profilesRes.data ?? []).map(p => [p.artist_id, {
      primaryWallet: p.primary_wallet as string | null,
      displayName: p.display_name as string | null,
      pfpUrl: p.profile_picture_url as string | null,
      twitter: p.twitter_handle as string | null,
    }])
  )
  const walletToProfileId = new Map<string, string>()
  for (const p of profilesRes.data ?? []) if (p.primary_wallet) walletToProfileId.set(p.primary_wallet, p.artist_id)
  for (const w of walletsRes.data ?? []) walletToProfileId.set(w.wallet_address, w.artist_id)
  const overrideMap = new Map<string, string>()
  for (const o of overridesRes.data ?? []) overrideMap.set(`${o.battle_id}|${o.wallet}`, o.artist_id)

  function resolveWallet(battleId: number, wallet: string, fallbackName: string, twitter: string | null) {
    const overrideId = overrideMap.get(`${battleId}|${wallet}`)
    const ownerId = walletToProfileId.get(wallet)
    const profileId = overrideId ?? ownerId
    if (profileId) {
      const p = profileById.get(profileId)
      // A sub-profile reassigned by override (e.g. "AI LUI") has no wallet of
      // its own and doesn't own the battle row's X handle.
      const viaOverride = !!overrideId && overrideId !== ownerId
      if (p) return {
        key: profileId,
        profileId,
        wallet: p.primaryWallet ?? wallet,
        name: (p.displayName ?? fallbackName).trim(),
        pfpUrl: p.pfpUrl,
        twitterHandle: (p.twitter ?? (viaOverride ? null : twitter))?.replace(/^@/, '').trim() || null,
      }
    }
    return { key: wallet, profileId: null, wallet, name: fallbackName.trim(), pfpUrl: null, twitterHandle: twitter?.replace(/^@/, '').trim() || null }
  }

  function resolvedPairKey(b: RawBattle): string {
    const r1 = resolveWallet(b.battle_id, b.artist1_wallet, b.artist1_name, b.artist1_twitter)
    const r2 = resolveWallet(b.battle_id, b.artist2_wallet, b.artist2_name, b.artist2_twitter)
    return [r1.key, r2.key].sort().join('|')
  }

  const sorted = [...battles].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())

  const groups: { key: string; battles: RawBattle[] }[] = []
  for (const b of sorted) {
    const key = resolvedPairKey(b)
    const bTime = new Date(b.created_at).getTime()
    let matched: (typeof groups)[0] | null = null
    for (let i = groups.length - 1; i >= 0; i--) {
      const g = groups[i]
      if (g.key !== key) continue
      const lastTime = new Date(g.battles[g.battles.length - 1].created_at).getTime()
      if (bTime - lastTime <= GROUP_WINDOW_MS) { matched = g; break }
    }
    if (matched) matched.battles.push(b)
    else groups.push({ key, battles: [b] })
  }

  const now = Date.now()
  const round = (n: number) => Math.round(n * 10000) / 10000

  const events: MainEvent[] = groups.map(group => {
    const firstBattle = group.battles[0]
    const r1 = resolveWallet(firstBattle.battle_id, firstBattle.artist1_wallet, firstBattle.artist1_name, firstBattle.artist1_twitter)
    const r2 = resolveWallet(firstBattle.battle_id, firstBattle.artist2_wallet, firstBattle.artist2_name, firstBattle.artist2_twitter)

    let r1RoundWins = 0, r2RoundWins = 0
    let totalVolume = 0
    const rounds: EventRound[] = []

    // Maps a raw "artist_a"/"artist_b" factor value (relative to this round's
    // own battle.artist1/artist2) onto the event's resolved artist1/artist2
    // sides — same swap `r1IsArtist1` already applies to pools/volumes below,
    // since battle_artist_overrides can make a round's artist1 correspond to
    // the event's artist2.
    function resolveFactorSide(raw: string | null, r1IsArtist1: boolean): 'artist1' | 'artist2' | null {
      if (!raw) return null
      const isA = raw === 'artist_a'
      const isR1 = r1IsArtist1 ? isA : !isA
      return isR1 ? 'artist1' : 'artist2'
    }

    group.battles.forEach((b, i) => {
      const bR1 = resolveWallet(b.battle_id, b.artist1_wallet, b.artist1_name, b.artist1_twitter)
      const r1IsArtist1 = bR1.key === r1.key
      const aWon = Number(b.winner_artist_a ?? 0) >= 1
      const r1Won = r1IsArtist1 ? aWon : !aWon
      if (r1Won) r1RoundWins++; else r2RoundWins++

      const vol = (b.total_volume_a ?? 0) + (b.total_volume_b ?? 0)
      totalVolume += vol
      const live = isBattleLive({ created_at: b.created_at, battle_duration: b.battle_duration }, now)

      rounds.push({
        battleId: b.battle_id,
        roundNumber: i + 1,
        winnerSide: r1Won ? 'artist1' : 'artist2',
        artist1PoolSol: round(r1IsArtist1 ? (b.artist1_pool ?? 0) : (b.artist2_pool ?? 0)),
        artist2PoolSol: round(r1IsArtist1 ? (b.artist2_pool ?? 0) : (b.artist1_pool ?? 0)),
        artist1VolumeSol: round(r1IsArtist1 ? (b.total_volume_a ?? 0) : (b.total_volume_b ?? 0)),
        artist2VolumeSol: round(r1IsArtist1 ? (b.total_volume_b ?? 0) : (b.total_volume_a ?? 0)),
        createdAt: b.created_at,
        endsAt: new Date(new Date(b.created_at).getTime() + (b.battle_duration ?? 0) * 1000).toISOString(),
        live,
        url: `https://wavewarz.info/battles/${b.battle_id}`,
        humanJudgeWinner: resolveFactorSide(b.main_event_human_judge, r1IsArtist1),
        xPollWinner: resolveFactorSide(b.main_event_x_poll_winner, r1IsArtist1),
        solVoteWinner: resolveFactorSide(b.main_event_sol_vote_winner, r1IsArtist1),
        judgedAt: b.main_event_judged_at,
        breakdownRecorded: !b.main_event_factor_sources
          && !!(b.main_event_human_judge || b.main_event_x_poll_winner || b.main_event_sol_vote_winner),
        factorSources: mainEventFactorSources(b),
        xPollUrl: b.main_event_x_poll_url,
        xPollVotesArtist1: r1IsArtist1 ? b.main_event_x_poll_votes_a : b.main_event_x_poll_votes_b,
        xPollVotesArtist2: r1IsArtist1 ? b.main_event_x_poll_votes_b : b.main_event_x_poll_votes_a,
      })
    })

    const lastBattle = group.battles[group.battles.length - 1]

    return {
      eventId: `event-${firstBattle.battle_id}`,
      eventSubtype: firstBattle.event_subtype ?? 'standard',
      live: rounds.some(r => r.live),
      artist1: { name: r1.name, wallet: r1.wallet, profileId: r1.profileId, profilePictureUrl: r1.pfpUrl, twitterHandle: r1.twitterHandle },
      artist2: { name: r2.name, wallet: r2.wallet, profileId: r2.profileId, profilePictureUrl: r2.pfpUrl, twitterHandle: r2.twitterHandle },
      roundsWon: { artist1: r1RoundWins, artist2: r2RoundWins },
      winnerSide: (r1RoundWins === r2RoundWins ? null : (r1RoundWins > r2RoundWins ? 'artist1' : 'artist2')) as 'artist1' | 'artist2' | null,
      tie: r1RoundWins === r2RoundWins && !rounds.some(r => r.live),
      totalVolumeSol: round(totalVolume),
      imageUrl: firstBattle.image_url,
      startedAt: firstBattle.created_at,
      endsAt: new Date(new Date(lastBattle.created_at).getTime() + (lastBattle.battle_duration ?? 0) * 1000).toISOString(),
      rounds,
    }
  }).sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime())

  return { events }
}
