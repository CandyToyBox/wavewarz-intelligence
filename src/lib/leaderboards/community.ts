import { createClient } from '@/lib/supabase/server'
import { fetchAll } from '@/lib/supabase/fetch-all'
import { getLiveSolPrice } from '@/lib/coingecko'
import { isBattleLive } from '@/lib/battle-metrics'

// Community leaderboard computation, shared by the Community board and the leaderboards landing page.

type RawBattle = {
  battle_id: number
  artist1_name: string
  artist1_wallet: string
  artist2_name: string
  artist2_wallet: string
  artist1_pool: number
  artist2_pool: number
  total_volume_a: number
  total_volume_b: number
  image_url: string | null
  status: string
  winner_decided: boolean | null
  winner_artist_a: number | null
  created_at: string
  battle_duration: number | null
  event_subtype: string | null
}

export type CommunityRow = {
  name: string
  wallet: string
  wins: number
  losses: number
  totalVolume: number
  battles: number
  winRate: number
  // Best image to show: battle image_url or profile picture from artist_profiles
  imageUrl: string | null
}

export async function getCommunityLeaderboard() {
  const supabase = await createClient()
  const [res, profilesRes, solPrice] = await Promise.all([
    // fetchAll paginates past the 1000-row cap; .then keeps the {data} shape.
    fetchAll((from, to) => supabase
      .from('battles')
      .select('battle_id,artist1_name,artist1_wallet,artist2_name,artist2_wallet,artist1_pool,artist2_pool,total_volume_a,total_volume_b,image_url,status,winner_decided,winner_artist_a,created_at,battle_duration,event_subtype')
      .eq('is_community_battle', true)
      // Community = DIY artist/name/brand vs same. A song-vs-song (Audius)
      // battle is a Quick Battle even if it carries the community flag, so
      // exclude is_quick_battle here — community leaderboard is never song vs song.
      .eq('is_quick_battle', false)
      .eq('is_test_battle', false)
      .range(from, to)).then(data => ({ data })),
    // NOTE: benefit battles (event_subtype 'charity') are filtered out below in
    // JS — SQL neq() would also drop the NULL-subtype rows that make up most of
    // the leaderboard. A Benefit Battle (IndieZ vs ClassicZ, PolyRaiders wallet
    // on both sides) is a fundraiser, not a competitor rivalry, so it does not
    // belong in a ranked competitor list.
    supabase
      .from('artist_profiles')
      .select('primary_wallet,profile_picture_url'),
    getLiveSolPrice(),
  ])

  const allBattles = (res.data ?? []) as RawBattle[]
  const now = Date.now()
  const battles = allBattles
    .filter(b => !isBattleLive(b, now))
    // Benefit Battles are fundraisers, not rivalries — excluded from the ranked list.
    .filter(b => b.event_subtype !== 'charity')
  const pfpByWallet = new Map<string, string | null>(
    (profilesRes.data ?? []).map(p => [p.primary_wallet, p.profile_picture_url])
  )

  const map = new Map<string, CommunityRow>()

  for (const b of battles) {
    // Use admin-decided winner when available; fall back to pool comparison for undecided battles
    const aWon = (b.winner_decided && b.winner_artist_a !== null)
      ? Number(b.winner_artist_a) >= 0.5
      : (b.artist1_pool ?? 0) >= (b.artist2_pool ?? 0)
    const sides = [
      { wallet: b.artist1_wallet, name: b.artist1_name, won: aWon, volume: b.total_volume_a ?? 0, imageUrl: b.image_url },
      { wallet: b.artist2_wallet, name: b.artist2_name, won: !aWon, volume: b.total_volume_b ?? 0, imageUrl: b.image_url },
    ]
    for (const s of sides) {
      if (!s.wallet) continue
      const existing = map.get(s.wallet) ?? {
        name: s.name,
        wallet: s.wallet,
        wins: 0, losses: 0, totalVolume: 0, battles: 0, winRate: 0,
        // Prefer profile picture, fall back to battle image_url
        imageUrl: pfpByWallet.get(s.wallet) ?? s.imageUrl ?? null,
      }
      existing.battles++
      existing.totalVolume += s.volume
      if (s.won) existing.wins++; else existing.losses++
      map.set(s.wallet, existing)
    }
  }

  const rows = Array.from(map.values())
    .map(r => ({ ...r, winRate: r.battles > 0 ? Math.round(r.wins / r.battles * 100) : 0 }))
    .sort((a, b) => b.wins - a.wins || b.totalVolume - a.totalVolume)

  return { rows, solPrice }
}
