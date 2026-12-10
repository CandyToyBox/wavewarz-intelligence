/**
 * Where each Main Event judging factor came from.
 *
 * Until 2026-07-22 the judging panel saved only the final round winner. On
 * 2026-12-06 the missing breakdown was rebuilt from public records where it
 * could be (migrations/010_main_event_factor_sources.sql), and
 * battles.main_event_factor_sources records which factors were rebuilt.
 * A rebuilt value must never read as one the judge entered, so every API
 * response that shows a factor also shows its source.
 */

export type FactorSource =
  /** entered by hand in the wavewarz.info judging panel */
  | 'judging_panel'
  /** result of the public X poll (see xPollUrl / vote counts) */
  | 'x_poll'
  /** side with the bigger final SOL pool, on chain */
  | 'final_pool'
  /** not recorded; worked out from the 2-of-3 rule against the official winner */
  | 'two_of_three'

const REBUILT: Record<string, FactorSource> = { x_poll: 'x_poll', final_pool: 'final_pool', two_of_three: 'two_of_three' }

export type FactorSources = {
  humanJudge: FactorSource | null
  xPoll: FactorSource | null
  solVote: FactorSource | null
}

type Row = {
  main_event_human_judge: string | null
  main_event_x_poll_winner: string | null
  main_event_sol_vote_winner: string | null
  main_event_factor_sources: Record<string, unknown> | null
}

/** Source per factor; null where the factor itself is not known. */
export function mainEventFactorSources(b: Row): FactorSources {
  const raw = b.main_event_factor_sources ?? {}
  const pick = (value: string | null, key: string): FactorSource | null =>
    value ? REBUILT[String(raw[key] ?? '')] ?? 'judging_panel' : null
  return {
    humanJudge: pick(b.main_event_human_judge, 'humanJudge'),
    xPoll: pick(b.main_event_x_poll_winner, 'xPoll'),
    solVote: pick(b.main_event_sol_vote_winner, 'solVote'),
  }
}

