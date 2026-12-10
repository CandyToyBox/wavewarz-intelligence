import { createClient } from '@/lib/supabase/server'
import { fetchAll } from '@/lib/supabase/fetch-all'
import { platformMetrics, type MetricsBattle } from '@/lib/battle-metrics'

// Platform totals shared by the Statz overview and the leaderboards hub.
export async function getGlobalStats() {
  const supabase = await createClient()

  // fetchAll paginates past PostgREST's 1000-row cap so totals count every battle.
  const battles = await fetchAll<MetricsBattle & { unique_traders: number | null }>((from, to) => supabase
    .from('battles')
    .select('total_volume_a, total_volume_b, artist1_pool, artist2_pool, artist1_wallet, artist2_wallet, winner_artist_a, winner_decided, is_quick_battle, is_community_battle, is_main_battle, is_test_battle, event_subtype, created_at, unique_traders')
    .eq('is_test_battle', false)
    .range(from, to))

  if (!battles.length) return null

  // Single source of truth — identical to the admin Command Center.
  const m = platformMetrics(battles)

  return {
    totalVolume: m.totalVolume,
    totalBattles: battles.length,
    mainEvents: m.mainEvents,
    quickBattles: m.quickCount,
    totalArtistPayouts: m.artistPayouts,
  }
}
