# WaveWarZ Stats API — changelog

Every change to **what the public API returns** — a number, a field, a filter, or
how a record is computed. If you build on `wavewarz.info/api/public/*`, this is
the page to watch: a value moving under you without notice is a broken contract,
so we log it here.

Rendered at **wavewarz.info/api-docs/changelog**. Newest first.

**In scope:** response values, new/changed/removed fields, filter changes,
recomputations. **Not in scope:** internal database work with no API-visible
effect, UI-only changes, performance work.

**Entry shape:** date · endpoints affected · type (`ADDITIVE` — new optional
field, safe; `CORRECTION` — a wrong value fixed; `RECOMPUTE` — a formula changed;
`BREAKING` — a field renamed or removed) · what changed · how much your numbers
move · how to verify it yourself.

---

## 2026-12-31 — Quick Battle ties are no longer counted as a win and a loss; album art links fixed

**Endpoints:** `/leaderboards/songs`, `/artists/:id`, `/battles`, `/battles/:id`, `/games/battles/:id` and its events feed. **Type:** CORRECTION, plus ADDITIVE fields.

**What changed.** A Quick Battle is won 2 of 3 (Poll, Charts, DJ Wavy). When no song got there, we were giving the win to the bigger pool, or to the first song when the pools were level, and a loss to the other. Now neither song gets a win or a loss:
- **Tie:** wavewarz.com finished the battle and called it a tie. 76 battles, all since 2026-07-22.
- **No DJ Wavy pick:** when a battle has no pick, for example because a song was removed from Audius, Charts decide it and the bigger pool gets the win. These battles keep `winnerDecided: false` and `winnerSide: null` on `/battles`, because wavewarz.com never recorded a winner, but they do count in the song and artist records.
- **No result:** no DJ Wavy pick and level pools, or a battle still waiting for its result. One finished battle so far, 1798258264.

Ties and no results still count in `battles` and in volume. New fields:
- `/leaderboards/songs`: `ties` and `noResults`. `wins + losses + ties + noResults = battles`. `winRate` is now `wins / (wins + losses)`.
- `/artists/:id`: `record.quickBattle.ties` and `.noResults`.
- `/battles` and `/battles/:id`: `tie` (true or false). `winnerSide` is still null on a tie.
- Games feed: `outcome.winner` is `"tie"` on a tie. It said `"B"` before, which was wrong.

Battles before 2026-07-22 are unchanged. No stored result was edited.

**Earnings.** The onchain program settles on Charts alone, so on a tie the artist behind the bigger pool still receives the 5% bonus and the other receives 2%. When the pools are level everyone is refunded and there is no bonus, so `settlementBonusSol` on `/artists/:id` drops slightly for artists with a level-pool tie.

**Album art.** `albumArtUrl` and `artUrl` pointed at single Audius servers, and 186 of 1,113 (17%) were down. They now use a server that has every cover. On `/leaderboards/songs`, songs past the first 1,000 saved were also missing `artUrl`, `genre` and `artistName`; they are filled in now.

**How much your numbers move:** 80 of the top 500 songs by volume change record. Example: Fuck yo feelingZ goes from 23-7 to 21-6 with 3 ties.

**Verify:** `curl "https://wavewarz.info/api/public/battles/1796269125"` returns `tie: true` and `winnerSide: null`.

## 2026-12-21 — Partner arenas: "claimed by traders", volume, artist fees, median and biggest battle; operators get a partner count

**Endpoints:** `/leaderboards/partners`, `/operators`. **Type:** ADDITIVE. No field was removed or renamed.

**What changed.**
- `/leaderboards/partners`: the settlement amount is now also returned as `claimedByTradersSol`, on each arena and each battle. It is the SOL traders take back when they claim after a battle settles, not what artists earn. `paidOutSol` stays, with the same value, so nothing you read breaks. Use `claimedByTradersSol` from now on.
- Each battle adds `volumeSol` (buys plus sells from the parsed trades), `artistFeesSol` (the artists' share of trade fees on that volume, the same rate the battle pages use) and `noTrades` (`true` for a battle with no trades, `null` when not known). Volume and fees are `null` where not every trade is recorded, and for every partner-listed battle: only their pool balances are read from chain, and a pool balance is not trading volume.
- Each arena adds `battlesWithTrades`, `battlesWithNoTrades`, `medianBattleSol` and `biggestBattle` (`battleId`, `claimedByTradersSol`, `shareOfTotal`), both over battles with trades only, plus `volumeSol` and `artistFeesSol` (`null` unless every battle's volume is known).
- `/operators`: each operator adds `listingMode`, `partnerListedBattles` and `totalBattles`. `listedBattles` still counts only battles in the main index (what `/battles` returns), which is why the ZAO WaveWarZ Arena showed 0 there and 2 on the partners board. `totalBattles` matches the partners board.

**How much your numbers move:** none. Every existing field keeps its value. For $ongChainn / WaveWarZ Africa: 19 battles, 1 with no trades, 2.595244 SOL claimed by traders, median battle 0.035459 SOL, biggest battle 1.630488 SOL (63% of the total), volume 3.980276 SOL.

**Verify:** `curl "https://wavewarz.info/api/public/leaderboards/partners"` and read `arenas[].claimedByTradersSol`, `medianBattleSol`, `biggestBattle`; `curl "https://wavewarz.info/api/public/operators"` and compare `totalBattles` with the partners board.

---

## 2026-12-10 — New: pending Quick Battle queue and live poll

**Endpoints:** `/quick-battles/queue` and `/quick-battles/:battleId/poll` (both new). **Type:** ADDITIVE.

**What changed.** Two read-only endpoints for the parts of a Quick Battle that live on wavewarz.com rather than in this database. `GET /api/public/quick-battles/queue` lists the pending and active queue entries (position, the two songs with title, handle, artwork, Audius track id and length, queued time) plus the skip state in SOL. `GET /api/public/quick-battles/:battleId/poll` gives the vote totals for side A and B, whether the poll is locked, and the final result once settled. Neither endpoint can write: voting, reserving and skipping stay on wavewarz.com and need a signed wallet. No wallet address, payment signature, reservation amount or per-user vote is returned. Both read wavewarz.com at request time, so if wavewarz.com is down they answer `502 upstream_unavailable`. Cached 15 seconds (queue) and 5 seconds (poll) at the edge.

**Limits.** Both are cached at the edge and also capped at 60 requests a minute per visitor (best effort, counted per server instance). Over the cap the answer is `429` with `error: rate_limited` and a `Retry-After` header.

**How much your numbers move:** none. No existing endpoint changed.

**Verify:** `curl "https://wavewarz.info/api/public/quick-battles/queue"` returns `queued` and `skip`; `curl "https://wavewarz.info/api/public/quick-battles/<battleId>/poll"` returns `votes` and `locked`.

---

## 2026-12-09 — New: partner arena leaderboard

**Endpoints:** `/leaderboards/partners` (new). **Type:** ADDITIVE.

**What changed.** A new endpoint and page (wavewarz.info/leaderboards/partners) list the arenas other than WaveWarZ itself that run battles on the WaveWarZ program. Arenas are ranked by battles, then by SOL paid out. `listingMode` tells you where an arena's battles are kept:
- `main`: in the main index, so they are also in `/battles` and `/stats`. This is $ongChainn / WaveWarZ Africa today.
- `partner`: read from chain into a separate list, and never counted in any WaveWarZ figure. The arena demo was granted this mode on 2026-12-09, and its 2 battles now show here.
- `off`: nothing listed.

`paidOutSol` is the settlement amount read from each battle account on chain. No volume is given for partner battles, because a pool balance is not trading volume.

**How much your numbers move:** none. No existing endpoint changed. The 2 arena-demo battles do not appear in `/battles`, `/stats` or any other leaderboard. `/reconciliation` still counts them under `notIndexed`.

**Verify:** `curl "https://wavewarz.info/api/public/leaderboards/partners"` should return 2 arenas, songchainn with 19 battles and arena-demo with 2.

---

## 2026-12-08 — Trader P&L shown again for 10 traders; 22 missing trades added in 4 battles

**Endpoints:** `/leaderboards/traders` (`dataComplete`, `netPnlSol`, `totalVolumeSol`, `tradeCount`, `battleCount`, `dataCompleteShare`) — **Type:** CORRECTION

**What changed.** A trader's P&L is only shown when every battle they traded in has had its full buy and sell history checked against the chain. Battles saved since 2026-11-24 were never marked as checked, so from then on any wallet that traded in one of them showed `dataComplete: false` and no P&L. On 2026-12-08 that was 10 of 170 traders. All 36 battles from 2026-11-24 to 2026-12-08 have now been checked against the chain: 34 had trades, 2 had none. New battles are now marked when they end, and a nightly check marks any the first pass missed.

The check also found 22 trades that were missing from 4 battles, because the battle never reached an ended state in our feed: `1796004004` (7 trades), `1796001945` (4), `1795999985` (10) and `1796099035` (1 more, 5 in all). They are now in the trade history.

**How much your numbers move:** `dataComplete` is `true` for all 170 traders (it was `false` for 10). `dataCompleteShare` is 0.963 (it counts the 66 battles with no trades as not checked). The 5 wallets that traded in those 4 battles gain their missing trades in `totalVolumeSol`, `tradeCount`, `battleCount` and P&L. No winner, withdrawal, artist earnings or `/stats` figure changed.

**Not changed:** battle `1796099035` stores 0.17 SOL of volume, while its 5 trades on chain add up to 0.22 SOL. Its volume is left as stored, pending review.

**Verify:** `curl "https://wavewarz.info/api/public/leaderboards/traders?limit=500"`: every row has `dataComplete: true`. `curl "https://wavewarz.info/api/public/battles/1795999985"` and compare with the buy and sell instructions on that battle's vault.

---

## 2026-12-06 — Main Event judging breakdown rebuilt for older rounds

**Endpoints:** `/battles`, `/battles/:id` (Main and Community `factors`), `/events` (each round) — **Type:** ADDITIVE (new `factorSources`, `xPollUrl`, `xPollVotesArtist1`, `xPollVotesArtist2`), plus factor values that were `null` and are now filled

**What changed.** Every Main Event round was judged, but until 2026-07-22 the judging panel saved only the final winner, not which way the human judge, X poll and SOL vote each went. For those rounds the breakdown is now rebuilt from public records where it can be, and each factor says where it came from in `factorSources`:

- `judging_panel`: entered by the judge in the panel (every factor saved since 2026-07-22).
- `x_poll`: the result of the public X poll for that round. `xPollUrl` links the poll; `xPollVotesArtist1` / `xPollVotesArtist2` are its final counts.
- `final_pool`: the side with the bigger final SOL pool, read from the chain. In the 51 rounds where the panel saved all three factors, the SOL vote was the bigger pool in 50.
- `two_of_three`: the judge's pick was not saved. The X poll and SOL vote went to different sides, so under the 2-of-3 rule the judge must have picked the official winner. This value agrees with the winner by construction, so leave it out of judge-agreement stats.

A factor that could not be rebuilt stays `null` with a `null` source. On `/events`, `breakdownRecorded` stays `false` for rebuilt rounds; it is `true` only when the panel saved the breakdown.

**How much your numbers move.** No winner, win/loss, volume or earnings figure changes. Of the 151 Main Event rounds that had no breakdown (116 of them standard): SOL vote filled for all 151; X poll for 95 (82 standard); human judge for 44 (38 standard). The judge stays `null` in 107 rounds, where the X poll and SOL vote agreed with the winner or there was no X poll. Three rounds where the X poll and SOL vote both went against the official result (1759886123, 1776042271, 1776544501) have the SOL vote only; they are being checked with the team.

**Note on timing.** The rebuilt values went into the database on 2026-12-06. Until the code with `factorSources` is deployed, `/battles` and `/events` already show the rebuilt factor values without their source.

**Verify:** `curl "https://wavewarz.info/api/public/battles/1748478141"`: `factors.xPollWinner` is `artist2` with `factorSources.xPoll: "x_poll"` and `xPollVotesArtist1: 3`, `xPollVotesArtist2: 11`; `factors.humanJudgeWinner` is `artist1` with source `two_of_three`; `winnerSide` is `artist1`, as before.

---

## 2026-12-04 — Look up one artist, filter by artist and year, and better artist identity

**Endpoints:** new `/artists/:id`; `/battles`, `/battles/:id`, `/events`, `/leaderboards/artists` — **Type:** ADDITIVE, plus CORRECTION for `twitterHandle` and for `wallet` on sub-profiles

**Look up one artist.** `GET /artists/:id` returns one artist's all-time record: Main Event wins and losses (counted per event), Quick Battle wins and losses (counted per song; a self-battle counts one win and one loss), volume, earnings, every linked wallet, and their battles. `:id` can be a profile id, a wallet, the X or Audius handle on their profile (`@` optional), an exact profile name, or an Audius handle from their Quick Battle song links. `matchedBy` says which one matched. 404 if nothing matches; 409 with `candidates` if more than one artist does. The numbers come from the same code as each artist's page on wavewarz.info. `volumeSol` and `earnings` cover every battle the artist played, Community Battles included, so they are usually higher than the Main-Events-only figures on `/leaderboards/artists`.

**Filters that used to be ignored.** Before this change, an unknown query parameter such as `artist` or `twitter` was silently ignored and the default feed came back. Now:

- `/battles` takes `artist` (same lookup as `/artists/:id`, every linked wallet included), `wallet` (either side), and `year` or `from` / `to`.
- `/events` takes `artist`, `year` or `from` / `to`, and `offset`, and returns `total` (the count before `limit`).
- `/leaderboards/artists` takes `year` or `from` / `to`. Without them it is all-time, as before.
- Every list response now echoes the `filters` it applied, and lists any parameter it did not recognise under `ignoredParams`. A malformed `year`, `from`, `to` or `wallet` returns 400.

**Artist identity on each battle side.** New fields on `artist1` / `artist2` in `/battles` and `/battles/:id`: `profileId`, `artistName` (the curated profile name; on a Quick Battle the existing `name` is the song title as typed), and `audiusHandle` (the Audius account that uploaded the song, else the one on the profile). Events and the artist leaderboard gain `profileId`. Events gain `tie`, and each round gains `breakdownRecorded`.

**Corrections.**

- `twitterHandle` on `/battles` and `/battles/:id` used to look only at an artist's primary wallet. It now uses every wallet linked to the artist and the artist's profile, and we filled in missing X and Audius handles on artist profiles from their own battle records. Quick Battle slots with an X handle: 1,948 → 2,440 of 3,028. Slots with at least one identity (profile, X or Audius): 3,028 of 3,028.
- On `/leaderboards/artists` and `/events`, a sub-profile (an artist identity that battles from another artist's wallet, such as AI LUI or Taji Kamikaze) reported its database id in `wallet`. It now reports the on-chain wallet it battled from, with `profileId` telling the two identities apart. A sub-profile also no longer borrows the X handle of the wallet's owner: Taji Kamikaze showed Cannon Jones 973's handle and now shows none.
- On `/leaderboards/artists` and `/events`, `twitterHandle` now prefers the handle on the artist's profile over the last one typed on a battle.
- Artist and song names lose stray leading and trailing spaces (" IndieZ" → "IndieZ"; 300+ Quick Battle song titles).

**Known gaps (data, not code).** Every Main Event round is judged and `winnerSide` is its result. For 116 of the 155 standard rounds, mostly before 2026-07-22, only that final result was saved, not which way the human judge, X poll and SOL vote each went (`breakdownRecorded: false`). On 2026-12-06 their breakdown was rebuilt where public records allow; see that entry. The events example in the docs used to show factor values for round 1783899858 that were never stored; it now shows the real nulls. Event numbers, team labels and X Space data are not in this API.

**How much your numbers move:** no win, loss, volume or earnings figure changes. `twitterHandle` is filled in where it was empty; `wallet` changes only for the two sub-profiles; names lose surrounding spaces.

**Verify:** `curl "https://wavewarz.info/api/public/artists/cannonjones973"` returns Cannon Jones 973 with `twitterHandle: "cannonjones973"`. `curl "https://wavewarz.info/api/public/events?artist=Hurric4n3Ike&subtype=standard"` returns one event, GODCLOUD 2–1 Hurric4n3Ike. `curl "https://wavewarz.info/api/public/battles?twitter=x"` lists `twitter` under `ignoredParams`.

---

## 2026-11-25 — Games API and Games MCP server

**Endpoints:** `GET /games/battles/:id` (new), `GET /games/battles/:id/events` (new), `GET /games/themes` (new), `POST /api/mcp/games` (new MCP server) — **Type:** ADDITIVE

New read-only endpoints for building games on WaveWarz battles, documented at
wavewarz.info/api-docs/games. Battle state carries the stored result only
(`outcome` is null until the battle is decided). Trade events come from the
vault's onchain history while live and from the trades table for history, each
with a game cue for the chosen theme. `netA` / `netB` are running buys minus
sells for animation, not settled pools. No existing endpoint or value changed.

---

## 2026-11-21 — Which arena ran each battle, and a volume correction

**Endpoints:** `/battles` and `/battles/:id` (new `operatorId`, `operatorAttributionBasis`, `launcherWallet`; new `operator` filter on the list), new `/operators` — **Type:** ADDITIVE. `/stats` (`volume.totalSol`) and `/battles` (`volumeSol`) for 30 battles — **Type:** CORRECTION

**Which arena ran each battle.** Every battle now says which arena ran it, so an arena can show only its own battles: `GET /battles?operator=<id>`, with the ids listed at `/operators`. The arena is worked out from two facts the chain records on every battle, the fee wallet and the wallet that launched it, set against the shared operator registry. Rules, in order: an operator explicitly claims the battle; the fee wallet is one the operator collects at; the fee wallet is a destination the operator declares it routes its cut to and the launcher is one of its own. Otherwise `operatorId` is `null`. Nothing is guessed. On the first run, 1,710 listed battles are WaveWarZ and 19 are $ongChainn / WaveWarZ Africa; none of the listed battles is unattributed. The attribution matches the protocol repository's own resolver on all 1,593 battles the two hold in common.

**A volume correction.** Thirty Quick Battles launched between 2025-12-02 and 2026-03-03 showed 0.00424 SOL of volume and one trade. Nothing traded: 0.00423864 SOL is exactly the rent every battle account and its vault must hold to exist on Solana. Their volume and trade count are now 0.

| | Before | After |
|---|---|---|
| `volume.totalSol` | 1017.0121 | 1016.8849 |
| Each of the 30 battles: `volumeSol`, trades, traders | 0.0042 SOL, 1, 1 | 0, 0, 0 |

**How much your numbers move:** platform volume falls by 0.1272 SOL (about 0.012%). Battle results, winners, pools and every other field are unchanged. The new operator fields add information and change nothing that existed.

**Verify:** `curl "https://wavewarz.info/api/public/battles?operator=songchainn"` returns 19 battles. `SELECT count(*) FROM battles WHERE is_test_battle = false AND trades_status = 'no_onchain_trades' AND total_volume_a + total_volume_b = 0.00423864` returns 0.

---

## 2026-11-21 — Two named battle counts, and a reconciliation endpoint

**Endpoints:** `/stats` (new `battles.listed`, `battles.onChainAccounts`, `battles.onChainAsOf`, and a new `reconciliation` block), new `/reconciliation` — **Type:** ADDITIVE

The chain and this index count different things, and pages that mixed the two numbers without saying which was which ended up disagreeing with themselves. Both numbers now have names.

- `battles.onChainAccounts` is every battle account the WaveWarZ program holds on Solana, test battles and launches that never traded included.
- `battles.listed` is the real battles this index lists. It is the same number as `battles.total`, which is unchanged.
- `/reconciliation` accounts for every battle between the two: `onChainAccounts = listed + testBattlesExcluded + notIndexed`. Test battles are left out of every public number on purpose. The rest, battles on chain that never reached this index, are almost all abandoned launches that hold no SOL; any that still hold SOL are named, with the amount.

Read once a day from the chain. On the first reading: 1,871 on chain, 1,729 listed, 86 test battles left out, and 56 not indexed, of which 7 still hold SOL (0.1775 SOL in total).

**How much your numbers move:** nothing existing changes. No value, field or filter is altered; these are new fields only.

**Verify:** `curl https://wavewarz.info/api/public/reconciliation` and check that `onChainAccounts` equals `listed + testBattlesExcluded + notIndexed.count`.

---

## 2026-11-21 — Three trader withdrawals added to two more battles

**Endpoints:** `/stats` (`traderClaims.totalSol`, `traderClaims.withdrawalCount`), `/leaderboards/traders` where a trader's withdrawals are counted — **Type:** CORRECTION

The follow-up to the 2026-11-19 entry below. A sweep of battles that never received a final status found two more with withdrawals on chain that we had not recorded. They were read from the chain and added.

| Battle | Withdrawals added | SOL |
|---|---|---|
| `1793069326` | 1 | 0.1428 |
| `1794889708` | 2 | 0.0527 |

**How much your numbers move:** `traderClaims.totalSol` rises by 0.1955 SOL, from 530.5925 to 530.7880 SOL, and `withdrawalCount` rises by 3, from 3,663 to 3,666 (before any withdrawals made by traders since). Battle results, winners and volume are not changed. The other 16 battles of that kind hold no withdrawals on chain.

**Verify:** `SELECT count(*), sum(amount_sol) FROM trades WHERE trade_type = 'claim' AND battle_id IN (1793069326, 1794889708)` returns 3 and 0.1955.

---

## 2026-11-19 — Eight trader withdrawals added to five battles

**Endpoints:** `/stats` (`traderClaims.totalSol`, `traderClaims.withdrawalCount`), `/leaderboards/traders` where a trader's withdrawals are counted — **Type:** CORRECTION

Five battles were missing trader withdrawals that happened on chain. They were read again from the chain and added. Each of these battles was one whose final status never reached our record, so the nightly check skipped it.

| Battle | Withdrawals added | SOL |
|---|---|---|
| `1787568630` | 1 | 0.0493 |
| `1788019189` | 2 | 0.1034 |
| `1789007976` | 2 | 0.2364 |
| `1792030153` | 1 | 0.1428 |
| `1792635467` | 2 | 0.3841 |

**How much your numbers move:** `traderClaims.totalSol` rises by 0.9160 SOL, from 529.6765 to 530.5925 SOL, and `withdrawalCount` rises by 8, from 3,655 to 3,663. The traders' profit and loss on those battles move by the same amounts. Battle results, winners and volume are not changed.

**Not changed in this entry:** two more battles carried withdrawals on chain; they are in the 2026-11-21 entry above. The nightly check is being widened to include battles whose final status never arrived, so this class of gap is caught automatically from then on.

**Verify:** `SELECT count(*), sum(amount_sol) FROM trades WHERE trade_type = 'claim' AND battle_id IN (1787568630, 1788019189, 1789007976, 1792030153, 1792635467)` returns 8 and 0.9160.

---

## 2026-11-16 — Two new read endpoints: calendar and WaveZStation

**Endpoints:** `GET /calendar` (new), `GET /wavezstation` (new) — **Type:** ADDITIVE

`/calendar` returns the schedule shown at wavewarz.info/calendar: the standing weekly
shows and the dated events from today (Eastern) onward. `/wavezstation` passes through
the song drops listed on wavezstation.com so another site can read them from a browser;
the numbers are WaveZStation's and nothing is stored on wavewarz.info. No existing
endpoint or value changed.

---

## 2026-11-16 — New write-only endpoint for site forms

**Endpoints:** `POST /forms` (new) — **Type:** ADDITIVE

A new endpoint accepts form submissions from the WaveWarZ sites (Featured Battle
applications, sponsorship, support, feedback, Sunday reminders). It is write-only:
it returns `{ "ok": true }` or an error and never returns stored data. No existing
endpoint or value changed.

---

## 2026-10-12 — One battle's volume restored; two Quick Battles' winners filled in

**Endpoints:** `/stats` (`volume.totalSol`), `/battles`, `/battles/:id` (`volumeSol` per artist; `winnerDecided` and `winnerSide`), `/leaderboards/songs` where they count wins — **Type:** CORRECTION

**Battle `1760215752` volume.** It served 0.5539 and 0.3058 SOL (0.8597 in all) until September, then dropped to 0.2023 and 0.1905 SOL, exactly its two pools. The cause was the webhook: a re-sent delivery for an old battle replaced the chain-derived volume with the payload figure or the pool (fixed in code the same day, so a battle that already has trade rows keeps its volume). It is back to 0.5539 and 0.3058 SOL, which equals the sum of its 15 trade rows and a fresh read of the vault. `volume.totalSol` in `/stats` rises by 0.4669 SOL, from 980.0881 to 980.5551 SOL (rounded).

**Battles `1789610754` and `1789787083` winners.** Both Quick Battles from September had no stored winner (`winnerDecided` false). wavewarz.com shows artist 1 as the winner of both: poll artist 1, charts artist 1, DJ Wavy artist 2, two of three. Their results were filled in from the wavewarz.com record. `winnerDecided` is now true and `winnerSide` is `artist1` for both; song leaderboards that count wins may move for the songs involved.

**Not changed:** the 30 non-test battles that store 0.0042 on artist 2 against 0 on chain are still as stored, pending a question to the wavewarz.com team.

---

## 2026-10-12 — Five Quick Battles from October 9-10 added (they were missing from the index)

**Endpoints:** `/stats` (`volume.totalSol`, battle and trade counts), `/battles`, `/battles/:id`, `/leaderboards/*` — **Type:** ADDITIVE (new records)

Five Quick Battles played on the night of October 9 to 10 UTC never reached the index while its storage was locked (see the status note of 2026-10-10). They have now been imported: `1791598241`, `1791598919`, `1791599596`, `1791600998` and `1791603005`. Their trades and volume were read from the chain, and their poll, DJ Wavy, chart and overall results were taken from the wavewarz.com record. No existing battle was changed.

**How much your numbers move:** `volume.totalSol` in `/stats` rises by 0.7700 SOL, from 979.3181 to 980.0881 SOL (battles: 0.1500, 0.1500, 0.1500, 0.1500 and 0.1700 SOL). Battle and trade counts rise by 5 and 14. Leaderboards that count songs, artists or traders may shift slightly where these songs or wallets appear.

**How to verify:** `GET /api/public/battles/1791603005`, or sum the buy and sell instructions on that battle's vault.

---

## 2026-10-12 — 84 older battles' volume lowered to what the chain shows (overstated at save time)

**Endpoints:** `/stats` (`volume.totalSol`), `/battles`, `/battles/:id` (`volumeSol` per artist), `/leaderboards/*` where they total volume — **Type:** CORRECTION

Unlike the two corrections before it, this one moves numbers **down**. 84 battles (created December 2025 to March 2026) stored a volume higher than the buys and sells actually recorded for them. The most likely cause is that these rows kept the volume wavewarz.com calculated and sent with the battle, saved before the chain hydration step, and that figure counts differently from a parse of the vault's buy and sell instructions. For every one of the 84, the chain figure agrees with the sum of the battle's buy and sell rows in our trades table, and 83 of the 84 also match an independent chain read by the protocol team. Each was recomputed from the vault with `scripts/fix-volume-from-chain.ts` (passing the battle ids), the same method as the earlier corrections. Only `volumeSol` changed; winners, pools and payouts were not touched.

**How much your numbers move:** these 84 battles together go from 25.7580 to 18.7709 SOL (-6.9871). `volume.totalSol` in `/stats` falls by the same 6.9871 SOL, to 979.3181 SOL. Biggest single moves: battle `1769653724` 3.5010 to 2.6411 SOL; battle `1767577018` 1.3872 to 0.9062 SOL; battle `1770604952` 3.3119 to 2.8567 SOL.

**Not changed:** battle `1760215752` goes the other way (stored 0.3928, recorded trades 0.8597 SOL). It is an undercount, not part of this group, and was left alone pending review.

**Verify:** `GET /api/public/battles/:id` for any id below; `volumeSol` per side should now match the sum of buys and sells on the battle's vault.

| Battle | Old volume (SOL) | New volume (SOL) |
|---|---|---|
| 1773363954 | 0.4441 | 0.2384 |
| 1773363064 | 0.1431 | 0.0710 |
| 1773283234 | 0.3441 | 0.2806 |
| 1773280776 | 0.1638 | 0.0960 |
| 1770864845 | 0.1855 | 0.1287 |
| 1770863942 | 0.2702 | 0.2378 |
| 1770861399 | 0.1914 | 0.1193 |
| 1770778723 | 0.3982 | 0.2492 |
| 1770777051 | 0.0555 | 0.0406 |
| 1770776178 | 0.1815 | 0.0998 |
| 1770691594 | 0.0417 | 0.0272 |
| 1770690939 | 0.0732 | 0.0492 |
| 1770687895 | 0.0535 | 0.0250 |
| 1770604952 | 3.3119 | 2.8567 |
| 1770433152 | 0.0968 | 0.0470 |
| 1770432513 | 0.0929 | 0.0499 |
| 1770429382 | 0.0594 | 0.0280 |
| 1770350374 | 0.0377 | 0.0170 |
| 1770347141 | 0.0515 | 0.0283 |
| 1770345879 | 0.0456 | 0.0253 |
| 1770344348 | 0.0633 | 0.0312 |
| 1770177866 | 0.0259 | 0.0110 |
| 1770173708 | 0.1274 | 0.0650 |
| 1770173066 | 0.0535 | 0.0340 |
| 1770086986 | 0.0358 | 0.0160 |
| 1770084659 | 0.2328 | 0.1352 |
| 1770084006 | 0.0732 | 0.0350 |
| 1770010188 | 0.0633 | 0.0492 |
| 1769832928 | 0.0850 | 0.0410 |
| 1769830084 | 0.0535 | 0.0250 |
| 1769827554 | 0.3982 | 0.2541 |
| 1769826345 | 0.0929 | 0.0597 |
| 1769740892 | 0.0791 | 0.0602 |
| 1769739113 | 0.4751 | 0.2464 |
| 1769738375 | 0.0929 | 0.0646 |
| 1769653724 | 3.5010 | 2.6411 |
| 1769569533 | 0.0633 | 0.0366 |
| 1769567444 | 0.1226 | 0.1078 |
| 1769565160 | 0.2603 | 0.1300 |
| 1769305856 | 0.0732 | 0.0461 |
| 1769223203 | 0.1323 | 0.0848 |
| 1769221921 | 0.2406 | 0.1569 |
| 1769220732 | 0.1815 | 0.1379 |
| 1769219479 | 0.6622 | 0.4079 |
| 1769138519 | 0.4475 | 0.2947 |
| 1769132963 | 0.7331 | 0.6713 |
| 1769049450 | 0.4770 | 0.3761 |
| 1769048390 | 0.4475 | 0.2989 |
| 1769046157 | 0.0929 | 0.0598 |
| 1768961859 | 0.2152 | 0.1262 |
| 1768269376 | 0.0947 | 0.0459 |
| 1768015447 | 0.9301 | 0.6855 |
| 1767836853 | 0.5007 | 0.4981 |
| 1767753460 | 0.0535 | 0.0250 |
| 1767750503 | 0.0830 | 0.0597 |
| 1767749917 | 0.2899 | 0.2077 |
| 1767664587 | 0.1165 | 0.0884 |
| 1767664032 | 0.1520 | 0.1291 |
| 1767663370 | 0.1480 | 0.1446 |
| 1767577994 | 0.8021 | 0.5120 |
| 1767577018 | 1.3872 | 0.9062 |
| 1767373620 | 0.0574 | 0.0270 |
| 1767234060 | 0.2525 | 0.1872 |
| 1767201371 | 0.2170 | 0.1178 |
| 1767113663 | 0.1934 | 0.1215 |
| 1766953252 | 0.0082 | 0.0037 |
| 1766768091 | 0.1362 | 0.0901 |
| 1766682027 | 0.1737 | 0.0923 |
| 1766078531 | 0.2249 | 0.1427 |
| 1765938925 | 0.1027 | 0.0500 |
| 1765908738 | 0.0062 | 0.0010 |
| 1765689611 | 0.0062 | 0.0010 |
| 1765557253 | 1.1271 | 1.0553 |
| 1765480411 | 0.1027 | 0.0500 |
| 1765472117 | 0.3644 | 0.3500 |
| 1765471580 | 0.4846 | 0.4633 |
| 1765402044 | 0.2012 | 0.1984 |
| 1765387532 | 0.5558 | 0.3553 |
| 1765323871 | 0.0161 | 0.0106 |
| 1765298109 | 0.1618 | 0.1460 |
| 1765211439 | 0.3194 | 0.1600 |
| 1765047821 | 0.4278 | 0.2955 |
| 1765046272 | 0.2111 | 0.1296 |
| 1765036044 | 0.0062 | 0.0017 |

---

## 2026-10-12 — 33 more pre-2026-04 battles' volume corrected (pool-fallback bug)

**Endpoints:** `/stats` (`volume.totalSol`), `/battles`, `/battles/:id` (`volumeSol` per artist), `/leaderboards/*` where they total volume — **Type:** CORRECTION

A follow-up to the 2026-09-13 correction. 33 more battles (all created before 2026-04-27) still stored volume equal to the pool, an undercount left by the retired `backfill-volume.ts`. The earlier repair's automatic sweep missed them because its query stops at 1,000 rows and these are older than the newest 1,000. Each was recomputed from the vault's buy and sell instructions on chain (`scripts/fix-volume-from-chain.ts`, passing the battle ids), the same method as before. Only `volumeSol` changed; winners, pools and payouts were not touched.

**How much your numbers move:** these 33 battles together go from 7.3034 to 32.3005 SOL (+24.9971). `volume.totalSol` in `/stats` moves from 961.7748 to 986.7719 SOL (+2.6%). Biggest single moves: battle `1757898875` 1.8753 to 6.7992 SOL, `1757207855` 0.0514 to 2.6899 SOL, `1753063414` 0.0816 to 1.6156 SOL.

**Verify:** `GET /api/public/battles/:id` for any id below; `volumeSol` per side should now match the sum of buys and sells on the battle's vault.

| Battle | Old volume (SOL) | New volume (SOL) |
|---|---|---|
| 1770949491 | 0.3654 | 0.4286 |
| 1770516000 | 0.0098 | 0.0100 |
| 1769988803 | 0.0123 | 0.0274 |
| 1768529618 | 0.0200 | 0.0693 |
| 1764207785 | 0.4120 | 0.7812 |
| 1764205612 | 0.0402 | 0.5751 |
| 1763864825 | 0.1036 | 0.5514 |
| 1763042352 | 0.0256 | 0.0260 |
| 1762740734 | 0.2010 | 1.2093 |
| 1761788317 | 0.0087 | 0.4756 |
| 1761438641 | 0.0367 | 0.2809 |
| 1761437309 | 0.0318 | 0.2262 |
| 1760666134 | 0.6277 | 0.8611 |
| 1760663446 | 0.1791 | 0.7340 |
| 1760576678 | 0.3138 | 1.0460 |
| 1760574699 | 0.1273 | 1.2622 |
| 1760226775 | 0.0001 | 0.0198 |
| 1759715433 | 0.3682 | 2.0237 |
| 1759452150 | 0.0001 | 0.3969 |
| 1758505532 | 0.4037 | 2.3058 |
| 1758503315 | 0.1462 | 2.1584 |
| 1757898875 | 1.8753 | 6.7992 |
| 1757211619 | 0.0139 | 0.3156 |
| 1757207855 | 0.0514 | 2.6899 |
| 1756689557 | 0.8970 | 2.8626 |
| 1754876069 | 0.3833 | 1.9035 |
| 1754605788 | 0.0010 | 0.0050 |
| 1753856330 | 0.0001 | 0.0595 |
| 1753063414 | 0.0816 | 1.6156 |
| 1752335404 | 0.0030 | 0.0089 |
| 1751837807 | 0.2630 | 0.2670 |
| 1751421607 | 0.2069 | 0.2100 |
| 1751420288 | 0.0936 | 0.0950 |

## 2026-09-13 — 29 pre-2026-04 battles' volume corrected (pool-fallback bug)

**Endpoints:** `/stats` (`volume.totalSol`), `/battles`, `/battles/:id` (`volumeSol` per artist) — **Type:** CORRECTION

29 battles (24 from 2025-07-21 → 2026-03-10, plus 5 later single-trade battles
where the values coincidentally matched) had `volumeSol` exactly equal to
`poolSol` per artist side — a known-bad backfill (`scripts/backfill-volume.ts`,
retired) had written pool-adjacent chain state into the volume field instead of
true buy+sell flow, and the correct tool's auto-sweep never caught these because
they're old enough that a prior Helius pass returned no vault history for them.

Recomputed all 29 directly from vault buy/sell instruction data
(`scripts/fix-volume-from-chain.ts`). Net effect is small platform-wide (most of
these are low-volume early battles) but several individual battles move
meaningfully — e.g. battle `1753061890`: 1.7406 → 2.8110 SOL;
`1753665241`: 0.6370 → 2.3570 SOL. Full before/after list in the commit.

**Verify:** `GET /api/public/battles/:id` for any of the 29 IDs above — `volumeSol`
per side should no longer equal `poolSol` unless the battle genuinely had one
buy and no sell.

## 2026-09-09 — artist trade-fee rate corrected to 1.005%

**Endpoints:** `/stats` (`artistPayouts`), `/battles/:id` (`artistEarnings`), `/leaderboards/artists` (`totalEarnings`) — **Type:** RECOMPUTE

The per-trade fee is **1.500%** of gross buy volume, and the program splits it
**67 / 33 between the artist and the platform** — so the artist's share is
**1.005%** and the platform's is **0.495%**, not the 1.00% / 0.50% our older docs
stated. Confirmed by decomposing the on-chain SOL transfers on every buy across a
223-buy sample: the artist leg lands at exactly 1.0050%, the platform leg at
0.4950%.

**How much your numbers move:** artist trading-fee figures rise about **0.5%
relative** (roughly 9.28 → 9.33 SOL platform-wide). Platform figures fall ~1%
relative. Settlement bonuses (5% / 2% / 3% of the loser pool) are unchanged.

## 2026-09-09 — trader P&L and volume rebuilt from chain

**Endpoints:** `/leaderboards/traders` — **Type:** CORRECTION + ADDITIVE

The `trades` table was only holding **~43% of buy value and ~46% of sell value** —
per-trade rows are captured from a battle's on-chain vault history, and the fetch
was silently truncating on the largest battles. The trader leaderboard's
`netPnlSol`, `totalVolumeSol` and win/loss all derive from that table, so
aggregate trader P&L was reading **+204 SOL** when the real figure is about **−17**
(and that −17 is simply the fees flowing to artists and the platform — traders in
aggregate net out to roughly minus the fee, by design).

**The full trade history was re-fetched from chain.** After the rebuild:

| leg | now | on-chain | match |
|---|---|---|---|
| buys, by value | 712.73 SOL | 714.32 | 99.8% |
| sells, by value | 212.75 SOL | 213.89 | 99.5% |
| claims, by value | 478.51 SOL | 483.48 | 99.0% |
| distinct traders | 157 | 157 | complete |

**Aggregate trader P&L now reads −19.88 SOL** (vs an independent chain rebuild of
−17.04). **23 wallets in profit** (was showing 64); the 38 wallets that showed a
positive P&L with zero trades are gone.

**Each trader now carries `dataComplete` (boolean).** It is `true` only when
every battle that wallet traded has a fully verified trade history. When `false`,
`netPnlSol` / `totalVolumeSol` / win-loss for that wallet are a **lower bound**
and the site hides the P&L figure. The response also carries
**`dataCompleteShare`** (0–1) — the fraction of battles verified so far (currently
~0.96). As the last battles verify, wallets flip to `true` with their real
numbers.

**Not affected:** `/stats` volume, artist payouts, and settlement come from a
different table (`battles`) that was independently reconstructed and holds up to
within 0.7%.

## 2026-09-09 — `total_distribution_amount` backfilled from chain

**Endpoints:** `/stats`, `/battles`, `/battles/:id` — **Type:** CORRECTION

`total_distribution_amount` (the total SOL a battle settled) was populated by a
step that silently failed on most battles — it summed to ~44 SOL across 197
battles. It is now **449 SOL across 1,436 battles**, read directly from the
on-chain Battle account. Only that field changed; recorded winners were not
touched.

**How much your numbers move:** anything using `total_distribution_amount`, or a
"platform paid out" / "total settled" figure derived from it, rises roughly 10x.

**Verify:** `SELECT SUM(total_distribution_amount) FROM battles WHERE NOT is_test_battle` → ~449.

## 2026-09-08 — Quick Battle artist records count per song

**Endpoints:** none yet (`/leaderboards/artists` is Main-Event-only and unaffected; logged because it governs any future Quick-Battle artist record) — **Type:** RECOMPUTE

An artist's Quick Battle win/loss is the sum of their **songs'** outcomes, not
one flag per battle. When an artist runs two of their own songs against each
other (about 1 in 4 Quick Battles historically), one song wins and one loses — so
that contributes **one win and one loss** to the artist, not a coin flip.
"Opponents defeated" for Quick Battles excludes self and reads as unique other
artists — "battled X artists' songs".

**How much your numbers move:** win *rate* barely shifts (an equal win and loss
are added); records get heavier — e.g. one artist goes 110-70 → 146-96.

## 2026-09-08 — community leaderboard excludes Benefit Battles

**Endpoints:** none (the community leaderboard is a site page, not a public API endpoint; logged for completeness) — **Type:** CORRECTION

Benefit Battles (charity fundraisers, both sides on one wallet) were collapsing
into a single competitor row with an equal win/loss. They are now filtered out —
they're fundraisers, not rivalries.

---

## Coming soon (not shipped yet)

### `launcher_wallet` — ADDITIVE
A new field on `/battles` and `/battles/:id`: the wallet that actually created
the battle on chain. It differs from the existing `creator_wallet` (a UI hint
from wavewarz.com that is wrong about a third of the time), which will stay and
be relabelled in the docs as a soft hint.

### `volume_source` — ADDITIVE
A new field on `/battles` and `/battles/:id`: an enum
(`chain_trades` | `pool_field` | `site` | `unknown`) saying how that battle's
`total_volume_*` was derived, so you can filter on volume confidence.

---

## Before this changelog (2026-07)

No formal changelog was kept before September 2026. Known API-affecting changes:
**2026-07-18** — public API launch (7 endpoints); **2026-07-21** — Quick Battle
winners backfilled and the `factors` object added to battle responses;
**2026-04** — historical trading-volume figures repaired for battles that settled
before 2026-04-27.
