import { createClient } from '@/lib/supabase/server'
import { fetchAll } from '@/lib/supabase/fetch-all'
import { calculateArtistEarnings } from '@/lib/wavewarz-math'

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
 * Compared across arenas: battle count and the SOL claimed by traders (the
 * settlement amount, byte 249 of the battle account: what traders take back
 * when they claim, NOT what artists earn). Trading volume and artist trade fees
 * come from the parsed buy and sell trades, so they exist only for main-listed
 * battles whose trades are fully indexed. Partner-listed battles carry only
 * pool balances, and a pool balance is NOT volume (it falls to about 0 after
 * settlement), so their volume and fees are null, never guessed.
 */

export type PartnerBattle = {
  battleId: number
  operatorId: string
  startedAt: string | null
  /** SOL traders take back when they claim (settlement amount, read on chain). */
  claimedByTradersSol: number
  /** Same value as claimedByTradersSol. Old name, kept so existing readers do not break. */
  paidOutSol: number
  /** Buy plus sell volume from parsed trades. null when not known (partner listing, or trades not fully indexed). */
  volumeSol: number | null
  /** The artists' share of trade fees on that volume. null when volume is null. */
  artistFeesSol: number | null
  /** true: no trades at all. false: traded. null: not known. */
  noTrades: boolean | null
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
  /** Battles that had at least one trade (or are not known to have had none). */
  battlesWithTrades: number
  /** Battles known to have had no trades. */
  battlesWithNoTrades: number
  claimedByTradersSol: number
  /** Same value as claimedByTradersSol. Old name, kept so existing readers do not break. */
  paidOutSol: number
  /** Median SOL claimed by traders per battle, over battles with trades. */
  medianBattleSol: number | null
  /** The battle with the most SOL claimed by traders. */
  biggestBattle: { battleId: number; claimedByTradersSol: number; shareOfTotal: number } | null
  /** Sum over the arena's battles. null if any battle's volume is not known. */
  volumeSol: number | null
  artistFeesSol: number | null
  lastBattleAt: string | null
}

type OperatorRow = { operator_id: string; name: string; home: string | null; registered: string | null; status: string; listing_mode: string }
type MainBattleRow = { battle_id: number; operator_id: string; created_at: string | null; total_distribution_amount: number | string | null; winner_decided: boolean | null; total_volume_a: number | string | null; total_volume_b: number | string | null; trades_status: string | null }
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
        .select('battle_id, operator_id, created_at, total_distribution_amount, winner_decided, total_volume_a, total_volume_b, trades_status')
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
    ...mainRows.map(b => {
      const claimed = Number(b.total_distribution_amount) || 0
      // Volume is trustworthy only once every trade of the battle is indexed.
      const known = b.trades_status === 'complete' || b.trades_status === 'no_onchain_trades'
      const volA = Number(b.total_volume_a) || 0
      const volB = Number(b.total_volume_b) || 0
      const volumeSol = known ? round(volA + volB) : null
      return {
        battleId: Number(b.battle_id),
        operatorId: b.operator_id,
        // battle_id is the on-chain start second
        startedAt: new Date(Number(b.battle_id) * 1000).toISOString(),
        claimedByTradersSol: claimed,
        paidOutSol: claimed,
        volumeSol,
        artistFeesSol: known ? round(calculateArtistEarnings(volA, 0, false).tradingFees + calculateArtistEarnings(volB, 0, false).tradingFees) : null,
        noTrades: b.trades_status === 'no_onchain_trades' ? true : volumeSol === null ? null : volumeSol === 0,
        settled: claimed > 0 || b.winner_decided === true,
        source: 'main' as const,
      }
    }),
    ...partnerRows.map(b => {
      const claimed = Number(b.distribution_sol) || 0
      return {
        battleId: Number(b.battle_id),
        operatorId: b.operator_id,
        startedAt: new Date(b.started_at ?? Number(b.battle_id) * 1000).toISOString(),
        claimedByTradersSol: claimed,
        paidOutSol: claimed,
        volumeSol: null,
        artistFeesSol: null,
        // Something to claim means someone traded. Nothing to claim proves nothing here.
        noTrades: claimed > 0 ? false : null,
        settled: b.settled === true,
        source: 'partner' as const,
      }
    }),
  ].sort((a, b) => b.battleId - a.battleId)

  const arenas: PartnerArena[] = operators.map(o => {
    const mine = battles.filter(b => b.operatorId === o.operator_id)
    const traded = mine.filter(b => b.noTrades !== true)
    const claimedTotal = round(mine.reduce((s, b) => s + b.claimedByTradersSol, 0))
    const biggest = traded.reduce<PartnerBattle | null>((m, b) => (!m || b.claimedByTradersSol > m.claimedByTradersSol ? b : m), null)
    const allVolumeKnown = mine.length > 0 && mine.every(b => b.volumeSol !== null)
    return {
      id: o.operator_id,
      name: o.name,
      home: o.home,
      registered: o.registered,
      listingMode: (['main', 'partner'].includes(o.listing_mode) ? o.listing_mode : 'off') as PartnerArena['listingMode'],
      battles: mine.length,
      battlesWithTrades: traded.length,
      battlesWithNoTrades: mine.length - traded.length,
      claimedByTradersSol: claimedTotal,
      paidOutSol: claimedTotal,
      medianBattleSol: median(traded.map(b => b.claimedByTradersSol)),
      biggestBattle: biggest ? {
        battleId: biggest.battleId,
        claimedByTradersSol: biggest.claimedByTradersSol,
        shareOfTotal: claimedTotal > 0 ? Math.round((biggest.claimedByTradersSol / claimedTotal) * 1000) / 1000 : 0,
      } : null,
      volumeSol: allVolumeKnown ? round(mine.reduce((s, b) => s + (b.volumeSol ?? 0), 0)) : null,
      artistFeesSol: allVolumeKnown ? round(mine.reduce((s, b) => s + (b.artistFeesSol ?? 0), 0)) : null,
      lastBattleAt: mine[0]?.startedAt ?? null,
    }
  }).sort((a, b) => b.battles - a.battles || b.claimedByTradersSol - a.claimedByTradersSol || a.name.localeCompare(b.name))

  return { arenas, battles }
}

function round(n: number): number {
  return Math.round(n * 1e6) / 1e6
}

function median(values: number[]): number | null {
  if (values.length === 0) return null
  const v = [...values].sort((a, b) => a - b)
  const mid = Math.floor(v.length / 2)
  return round(v.length % 2 ? v[mid] : (v[mid - 1] + v[mid]) / 2)
}
