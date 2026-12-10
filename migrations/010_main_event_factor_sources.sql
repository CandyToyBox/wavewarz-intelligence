-- 010: where each Main Event judging factor came from (2026-12-06)
--
-- Until 2026-07-22 the judging panel saved only the final round winner, not
-- which way the human judge, X poll and SOL vote each went. These columns let
-- the breakdown be rebuilt from public records and say so, so a rebuilt value
-- is never mistaken for one the judge entered.
--
-- main_event_factor_sources: null = every factor was entered in the judging
-- panel. Otherwise a map of factor -> source, only for the factors that were
-- rebuilt:
--   "xPoll":      "x_poll"       result of the public X poll (url + votes below)
--   "solVote":    "final_pool"   side with the bigger final SOL pool, on chain
--   "humanJudge": "two_of_three" not recorded; worked out from the 2-of-3 rule
--                                (X poll and SOL vote split, so the judge must
--                                have picked the official winner)
-- Winner columns are never touched by the rebuild.

ALTER TABLE battles ADD COLUMN IF NOT EXISTS main_event_factor_sources jsonb;
ALTER TABLE battles ADD COLUMN IF NOT EXISTS main_event_x_poll_url     text;
ALTER TABLE battles ADD COLUMN IF NOT EXISTS main_event_x_poll_votes_a integer;
ALTER TABLE battles ADD COLUMN IF NOT EXISTS main_event_x_poll_votes_b integer;
