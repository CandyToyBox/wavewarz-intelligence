import { createClient } from '@/lib/supabase/server'
import { fetchAll } from '@/lib/supabase/fetch-all'

/**
 * Partner arena leaderboard: every registered operator other than WaveWarZ
 * itself, and the battles it ran. Same source for the page
 * (/leaderboards/partners) and the public API (/api/public/leaderboards/partners).
 *
 * Where an arena's battles come from depends on its listing mode (the grant in
 * `operators.listing_mode`, set by hand, never by sync):
 *   main     its battles are in the main index (`battles`, operator_id = id)
 *   partner  its battles are pulled from chain into `partner_battles` by the
 *            nightly census, and are kept out of every WaveWarZ figure
 *   off      registered, nothing listed
 *
 * Only chain facts are compared across arenas: battle count and SOL paid out
 * (byte 249 of the battle account). Pool balances are NOT volume (they fall to
 * about 0 after settlement), so no volume is shown for partner-listed battles.
 */

export type PartnerBattle = {
  battleId: number
  operatorId: string
  startedAt: string | null
  paidOutSol: number
  settled: boolean
  source: 'main' | 'partner'
}

export type PartnerArena = {
  id: string
  name: string
  home: string | null
  registered: string | null
  listingMode: 'main' | 'partner' | 'off'
  battles: number
  paidOutSol: number
  lastBattleAt: string | null
}

type OperatorRow = { operator_id: string; name: string; home: string | null; registered: string | null; status: string; listing_mode: string }
type MainBattleRow = { battle_id: number; operator_id: string; created_at: string | null; total_distribution_amount: number | string | null; winner_decided: boolean | null }
type PartnerBattleRow = { battle_id: number; operator_id: string; started_at: string | null; distribution_sol: number | string | null; settled: boolean | null }

const WAVEWARZ_OPERATOR = 'wavewarz'

export async function getPartnerLeaderboard(): Promise<{ arenas: PartnerArena[]; battles: PartnerBattle[] }> {
  const supabase = await createClient()

  const { data: ops, error } = await supabase
    .from('operators')
    .select('operator_id, name, home, registered, status, listing_mode')
    .neq('operator_id', WAVEWARZ_OPERATOR)
    .eq('status', 'active')
  if (error) throw error
  const operators = (ops ?? []) as OperatorRow[]
  const mainIds = operators.filter(o => o.listing_mode === 'main').map(o => o.operator_id)
  const partnerIds = operators.filter(o => o.listing_mode === 'partner').map(o => o.operator_id)

  const [mainRows, partnerRows] = await Promise.all([
    mainIds.length === 0 ? Promise.resolve([] as MainBattleRow[]) : fetchAll<MainBattleRow>((from, to) =>
      supabase.from('battles')
        .select('battle_id, operator_id, created_at, total_distribution_amount, winner_decided')
        .in('operator_id', mainIds)
        .eq('is_test_battle', false)
        .order('battle_id', { ascending: false })
        .range(from, to)),
    partnerIds.length === 0 ? Promise.resolve([] as PartnerBattleRow[]) : fetchAll<PartnerBattleRow>((from, to) =>
      supabase.from('partner_battles')
        .select('battle_id, operator_id, started_at, distribution_sol, settled')
        .in('operator_id', partnerIds)
        .order('battle_id', { ascending: false })
        .range(from, to)),
  ])

  const battles: PartnerBattle[] = [
    ...mainRows.map(b => ({
      battleId: Number(b.battle_id),
      operatorId: b.operator_id,
      // battle_id is the on-chain start second
      startedAt: new Date(Number(b.battle_id) * 1000).toISOString(),
      paidOutSol: Number(b.total_distribution_amount) || 0,
      settled: (Number(b.total_distribution_amount) || 0) > 0 || b.winner_decided === true,
      source: 'main' as const,
    })),
    ...partnerRows.map(b => ({
      battleId: Number(b.battle_id),
      operatorId: b.operator_id,
      startedAt: new Date(b.started_at ?? Number(b.battle_id) * 1000).toISOString(),
      paidOutSol: Number(b.distribution_sol) || 0,
      settled: b.settled === true,
      source: 'partner' as const,
    })),
  ].sort((a, b) => b.battleId - a.battleId)

  const arenas: PartnerArena[] = operators.map(o => {
    const mine = battles.filter(b => b.operatorId === o.operator_id)
    return {
      id: o.operator_id,
      name: o.name,
      home: o.home,
      registered: o.registered,
      listingMode: (['main', 'partner'].includes(o.listing_mode) ? o.listing_mode : 'off') as PartnerArena['listingMode'],
      battles: mine.length,
      paidOutSol: Math.round(mine.reduce((s, b) => s + b.paidOutSol, 0) * 1e6) / 1e6,
      lastBattleAt: mine[0]?.startedAt ?? null,
    }
  }).sort((a, b) => b.battles - a.battles || b.paidOutSol - a.paidOutSol || a.name.localeCompare(b.name))

  return { arenas, battles }
}
