/**
 * The one place that decides what a Quick Battle's result counts as.
 *
 * A Quick Battle is won 2 of 3 (Poll + Charts + DJ Wavy). Sometimes nobody gets
 * there, and then neither song won and neither song lost:
 *
 *   tie   wavewarz.com finished the battle and called it a tie. Stored as
 *         winner_decided = true with winner_artist_a = null.
 *   none  there is no result: the battle is still waiting for one, or it ended
 *         with no DJ Wavy pick and level pools.
 *
 * When DJ Wavy has no pick, Charts decide: the bigger pool wins. He cannot judge
 * a song that is gone from Audius, so wavewarz.com leaves those battles open.
 * (Rule confirmed by Candy, 2026-12-31.)
 *
 * Both still count as a battle played and keep their volume. Neither counts as
 * a win or a loss, and neither enters the win rate.
 *
 * wavewarz.com has recorded ties since 2026-07-22. Older battles without a
 * stored winner keep the bigger-pool fallback they have always had.
 *
 * Money is separate. The onchain program settles on Charts alone: the bigger
 * pool is paid as the winner, and level pools are refunded in full with no
 * settlement bonus. Checked 2026-12-31 against the battle accounts of every tie
 * and no-result battle since 2026-07-22.
 *
 * Pure functions, no imports, so client and server code can both use it.
 */
export type QuickOutcome = 'a' | 'b' | 'tie' | 'none'
export type SongResult = 'win' | 'loss' | 'tie' | 'none'

export const TIES_RECORDED_SINCE = Date.parse('2026-07-22T00:00:00Z')

export type QuickOutcomeInput = {
  created_at: string
  battle_duration: number | null
  winner_decided: boolean | null
  winner_artist_a: number | boolean | string | null
  artist1_pool: number | null
  artist2_pool: number | null
  artist1_name?: string | null
  artist2_name?: string | null
  poll_winner?: string | null
  dj_wavy_winner?: string | null
}

/** Columns a query must select for quickOutcome() to be right. */
export const QUICK_OUTCOME_COLUMNS = 'created_at,battle_duration,winner_decided,winner_artist_a,artist1_pool,artist2_pool,artist1_name,artist2_name,poll_winner,dj_wavy_winner'

/** Side with the bigger pool, or null when the pools are level. */
export function chartsLeader(b: Pick<QuickOutcomeInput, 'artist1_pool' | 'artist2_pool'>): 'a' | 'b' | null {
  const p1 = Number(b.artist1_pool ?? 0), p2 = Number(b.artist2_pool ?? 0)
  return p1 > p2 ? 'a' : p2 > p1 ? 'b' : null
}

/**
 * Who took the Charts factor. Same as the bigger pool, except when the pools
 * read level: then the stored Charts result decides (five October battles were
 * imported without pool numbers), and without one it is a tie (null).
 */
export function chartsFactor(b: Pick<QuickOutcomeInput, 'artist1_pool' | 'artist2_pool'> & { quick_battles_chart_winner?: string | null }): 'a' | 'b' | null {
  return chartsLeader(b) ?? factorSide(b.quick_battles_chart_winner)
}

export function factorSide(raw: string | null | undefined, name1?: string | null, name2?: string | null): 'a' | 'b' | null {
  const v = (raw ?? '').trim().toLowerCase()
  if (!v || v === 'tie') return null
  if (v === 'a' || v === 'artist_a') return 'a'
  if (v === 'b' || v === 'artist_b') return 'b'
  if (name1 && v === name1.trim().toLowerCase()) return 'a'
  if (name2 && v === name2.trim().toLowerCase()) return 'b'
  return null
}

export function quickOutcome(b: QuickOutcomeInput): QuickOutcome {
  if (b.winner_decided) {
    if (b.winner_artist_a === null || b.winner_artist_a === undefined) return 'tie'
    return Number(b.winner_artist_a) >= 0.5 ? 'a' : 'b'
  }
  const charts = chartsLeader(b)
  if (Date.parse(b.created_at) < TIES_RECORDED_SINCE) return charts ?? 'a'

  const factors = [charts, factorSide(b.poll_winner, b.artist1_name, b.artist2_name), factorSide(b.dj_wavy_winner, b.artist1_name, b.artist2_name)]
  if (factors.filter(f => f === 'a').length >= 2) return 'a'
  if (factors.filter(f => f === 'b').length >= 2) return 'b'
  if (charts && factors[2] === null && !resultPending(b)) return charts
  return 'none'
}

/** The battle is over with a winner that wavewarz.com never recorded, because DJ Wavy had no pick. */
export function wonWithoutPick(b: QuickOutcomeInput): boolean {
  const o = quickOutcome(b)
  return !b.winner_decided && (o === 'a' || o === 'b') && !resultPending(b) && Date.parse(b.created_at) >= TIES_RECORDED_SINCE
}

/** True while a result can still arrive: the battle is live or ended under 30 minutes ago. */
export function resultPending(b: { created_at: string; battle_duration: number | null }, nowMs: number = Date.now()): boolean {
  return nowMs < Date.parse(b.created_at) + (b.battle_duration ?? 0) * 1000 + 30 * 60_000
}

/** What the outcome means for the song on one side. */
export function sideResult(outcome: QuickOutcome, side: 'a' | 'b'): SongResult {
  if (outcome === 'tie' || outcome === 'none') return outcome
  return outcome === side ? 'win' : 'loss'
}

export type Tally = { wins: number; losses: number; ties: number; noResults: number }
export const emptyTally = (): Tally => ({ wins: 0, losses: 0, ties: 0, noResults: 0 })

export function addResult(t: Tally, r: SongResult): void {
  if (r === 'win') t.wins++
  else if (r === 'loss') t.losses++
  else if (r === 'tie') t.ties++
  else t.noResults++
}

/** Win rate over battles that had a winner. Null when there were none. */
export function winRateOf(t: Pick<Tally, 'wins' | 'losses'>): number | null {
  const decided = t.wins + t.losses
  return decided > 0 ? Math.round((t.wins / decided) * 100) : null
}

/**
 * Who the settlement paid as the winner, for a battle nobody won.
 * loserPool is 0 when the pools were level (everyone was refunded, no bonus).
 */
export function undecidedSettlement(b: Pick<QuickOutcomeInput, 'artist1_pool' | 'artist2_pool'>): { paidA: boolean; loserPool: number; level: boolean } {
  const lead = chartsLeader(b)
  const p1 = Number(b.artist1_pool ?? 0), p2 = Number(b.artist2_pool ?? 0)
  return { paidA: lead !== 'b', loserPool: lead === null ? 0 : Math.min(p1, p2), level: lead === null }
}
