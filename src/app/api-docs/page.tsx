import Link from 'next/link'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Public API — WaveWarZ Intelligence',
  description: 'Free, no-auth JSON API for querying WaveWarZ battle, artist, trader, and song data — built for AI agents and developers.',
}

function Code({ children }: { children: string }) {
  return (
    <pre className="rounded-lg border border-border bg-[#0a0f1a] p-4 overflow-x-auto text-xs leading-relaxed">
      <code className="text-[#95fe7c] font-mono whitespace-pre">{children}</code>
    </pre>
  )
}

function Param({ name, type, desc }: { name: string; type: string; desc: string }) {
  return (
    <tr className="border-b border-border/50">
      <td className="py-2 pr-4 font-mono text-xs text-[#7ec1fb] whitespace-nowrap">{name}</td>
      <td className="py-2 pr-4 font-mono text-xs text-muted-foreground whitespace-nowrap">{type}</td>
      <td className="py-2 text-xs text-gray-300">{desc}</td>
    </tr>
  )
}

function Endpoint({
  id, method, path, summary, params, example, response,
}: {
  id: string
  method: string
  path: string
  summary: string
  params?: { name: string; type: string; desc: string }[]
  example: string
  response: string
}) {
  return (
    <section id={id} className="space-y-4 scroll-mt-24">
      <div className="flex flex-wrap items-center gap-3">
        <span className="px-2 py-0.5 rounded bg-actiongreen/20 text-actiongreen text-[10px] font-bold tracking-widest border border-actiongreen/40">
          {method}
        </span>
        <code className="font-mono text-sm text-white">{path}</code>
      </div>
      <p className="text-sm text-gray-300">{summary}</p>

      {params && params.length > 0 && (
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-border">
              <th className="py-2 pr-4 text-[10px] uppercase tracking-widest text-muted-foreground">Param</th>
              <th className="py-2 pr-4 text-[10px] uppercase tracking-widest text-muted-foreground">Type</th>
              <th className="py-2 text-[10px] uppercase tracking-widest text-muted-foreground">Description</th>
            </tr>
          </thead>
          <tbody>
            {params.map(p => <Param key={p.name} {...p} />)}
          </tbody>
        </table>
      )}

      <div className="space-y-2">
        <p className="text-[10px] uppercase tracking-widest text-muted-foreground">Example request</p>
        <Code>{example}</Code>
      </div>
      <div className="space-y-2">
        <p className="text-[10px] uppercase tracking-widest text-muted-foreground">Example response (trimmed)</p>
        <Code>{response}</Code>
      </div>
    </section>
  )
}

const TOC = [
  { id: 'stats', label: 'GET /api/public/stats' },
  { id: 'reconciliation', label: 'GET /api/public/reconciliation' },
  { id: 'operators', label: 'GET /api/public/operators' },
  { id: 'battles-list', label: 'GET /api/public/battles' },
  { id: 'battles-detail', label: 'GET /api/public/battles/:id' },
  { id: 'events', label: 'GET /api/public/events' },
  { id: 'artist-detail', label: 'GET /api/public/artists/:id' },
  { id: 'lb-artists', label: 'GET /api/public/leaderboards/artists' },
  { id: 'lb-traders', label: 'GET /api/public/leaderboards/traders' },
  { id: 'lb-songs', label: 'GET /api/public/leaderboards/songs' },
  { id: 'lb-partners', label: 'GET /api/public/leaderboards/partners' },
  { id: 'calendar', label: 'GET /api/public/calendar' },
  { id: 'wavezstation', label: 'GET /api/public/wavezstation' },
]

export default function ApiDocsPage() {
  return (
    <div className="max-w-4xl mx-auto py-12 space-y-14 font-inter">
      <div className="space-y-4">
        <div className="flex items-center gap-3 flex-wrap">
          <h1 className="font-rajdhani text-4xl font-bold text-white tracking-tight">
            Public <span className="text-actiongreen">API</span>
          </h1>
          <span className="px-2 py-0.5 rounded bg-actiongreen/20 text-actiongreen text-[10px] font-bold tracking-widest border border-actiongreen/40">
            NO AUTH REQUIRED
          </span>
        </div>
        <p className="text-gray-300 text-sm max-w-2xl">
          Every trade, battle, and payout on WaveWarZ happens on Solana mainnet — it&apos;s already public.
          This API just makes it easy to query without running your own RPC indexer. Built for AI agents,
          dashboards, bots, and anyone who wants live WaveWarZ data in JSON. Free, read-only, no API key.
        </p>
        <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
          <span className="px-2 py-1 rounded bg-white/5 border border-border">Base URL: <code className="text-white">https://wavewarz.info</code></span>
          <span className="px-2 py-1 rounded bg-white/5 border border-border">Format: JSON</span>
          <span className="px-2 py-1 rounded bg-white/5 border border-border">CORS: open (*)</span>
          <span className="px-2 py-1 rounded bg-white/5 border border-border">Cache: 30–60s</span>
        </div>
        <p className="text-xs text-muted-foreground">
          Building on this data?{' '}
          <Link href="/api-docs/changelog" className="text-actiongreen underline decoration-actiongreen/40 hover:decoration-actiongreen">
            Read the changelog
          </Link>{' '}
          — every correction, new field, or recomputed value, with how much your numbers move.
        </p>
      </div>

      {/* Quick start */}
      <section className="space-y-3">
        <h2 className="font-rajdhani text-2xl font-bold text-white">Quick Start</h2>
        <p className="text-sm text-gray-300">No API key, no auth header, no rate-limit token — just call the endpoint.</p>
        <Code>{`curl https://wavewarz.info/api/public/stats`}</Code>
      </section>

      {/* Contents */}
      <section className="space-y-3">
        <h2 className="font-rajdhani text-2xl font-bold text-white">Endpoints</h2>
        <div className="grid sm:grid-cols-2 gap-2">
          {TOC.map(t => (
            <Link key={t.id} href={`#${t.id}`}
              className="px-3 py-2 rounded-lg border border-border bg-white/[0.02] hover:bg-white/5 transition-colors font-mono text-xs text-[#7ec1fb]">
              {t.label}
            </Link>
          ))}
        </div>
      </section>

      <Endpoint
        id="stats"
        method="GET"
        path="/api/public/stats"
        summary="Platform-wide totals: volume, live battle, artist payouts, trader claims, battle counts. The same numbers shown on the wavewarz.info homepage."
        example={`curl https://wavewarz.info/api/public/stats`}
        response={`{
  "updatedAt": "2026-07-18T11:32:05.023Z",
  "solPriceUsd": 74.95,
  "volume": { "totalSol": 41230.9, "totalUsd": 3090257.4, "last24hSol": 812.3, "last7dSol": 5104.1 },
  "liveBattle": null,
  "artistPayouts": { "totalSol": 412.3, "totalUsd": 30902.5, "note": "..." },
  "traderClaims": { "totalSol": 8210.1, "totalUsd": ..., "withdrawalCount": 3140, "note": "..." },
  "battles": { "total": 1904, "mainEvents": 88, "mainBattles": 264, "quickBattles": 1580, "communityBattles": 60,
               "listed": 1904, "onChainAccounts": 2046, "onChainAsOf": "2026-11-21T08:24:42Z" },
  "reconciliation": { "asOf": "2026-11-21T08:24:42Z", "onChainAccounts": 2046, "listed": 1904, "testBattlesExcluded": 86, "notIndexed": 56, "note": "..." }
}`}
      />

      <Endpoint
        id="reconciliation"
        method="GET"
        path="/api/public/reconciliation"
        summary="The chain and this index count different things. The WaveWarZ program holds a battle account for every battle ever launched, test battles and untraded launches included; the index lists real battles only. This endpoint publishes both counts and accounts for every battle between them: onChainAccounts = listed + testBattlesExcluded + notIndexed. Refreshed daily."
        example={`curl https://wavewarz.info/api/public/reconciliation`}
        response={`{
  "asOf": "2026-11-21T08:24:42Z",
  "onChainAccounts": 1871,
  "listed": 1729,
  "testBattlesExcluded": 86,
  "notIndexed": {
    "count": 56,
    "stillHoldingSol": { "count": 7, "sol": 0.177504 },
    "battles": [ { "battleId": 1793550349, "startedAt": "...", "holdingSol": 0.035123, "ended": true }, ... ]
  },
  "realBattlesMissingFromChain": 0,
  "newlyNotIndexedSinceLastCensus": [],
  "history": [ { "asOf": "...", "onChainAccounts": 1871, "listed": 1729, "testBattlesExcluded": 86, "notIndexed": 56 } ],
  "explanation": { "...": "plain-language definition of every field" }
}`}
      />

      <Endpoint
        id="operators"
        method="GET"
        path="/api/public/operators"
        summary="The arenas that run WaveWarZ battles, from the shared operator registry. A battle's arena is resolved from the chain's own fee wallet and launcher, never from what a caller claims. Pair an id with /api/public/battles?operator=<id> to show only that arena's battles. Battles no registered operator matches are reported as null, not guessed."
        example={`curl https://wavewarz.info/api/public/operators`}
        response={`{
  "operators": [
    { "id": "wavewarz", "name": "WaveWarZ", "home": "wavewarz.com", "registered": "2026-09-14", "status": "active",
      "listedBattles": 1710, "battlesUrl": "https://wavewarz.info/api/public/battles?operator=wavewarz" },
    { "id": "songchainn", "name": "$ongChainn / WaveWarZ Africa", "listedBattles": 19, "...": "..." }
  ],
  "unattributedListedBattles": 1,
  "note": "Attribution rules, in order: explicit claim, fee wallet, declared redirect plus registered launcher, otherwise unattributed."
}`}
      />

      <Endpoint
        id="battles-list"
        method="GET"
        path="/api/public/battles"
        summary="Flat, paginated feed of every battle — Main Events, Quick Battles, and Community Battles. Filter by type, artist, wallet or year, or fetch the single currently-live battle. On a Quick Battle, each side's name is the SONG TITLE as typed; who the artist is comes from profileId / artistName (curated profile), twitterHandle, and audiusHandle (the Audius account that uploaded the song). The response echoes the filters it applied, and lists any query parameter it did not recognise under ignoredParams instead of silently ignoring it."
        params={[
          { name: 'type', type: 'string', desc: `"main" | "quick" | "community" — omit for all types` },
          { name: 'live', type: 'boolean', desc: '"true" to return only the currently live battle (if any)' },
          { name: 'operator', type: 'string', desc: 'an operator id from /api/public/operators — only that arena\'s battles. Each battle also carries operatorId, operatorAttributionBasis and launcherWallet (null = unattributed).' },
          { name: 'artist', type: 'string', desc: 'one artist\'s battles, all types: profile id, wallet, X or Audius handle, or exact profile name (same lookup as /api/public/artists/:id, every linked wallet included). 404 if no artist matches, 409 with candidates if several do.' },
          { name: 'wallet', type: 'string', desc: 'battles where this exact wallet is on either side' },
          { name: 'year', type: 'number', desc: 'e.g. 2026 — battles created that calendar year (UTC)' },
          { name: 'from / to', type: 'ISO date', desc: 'battles created on or after from and before to' },
          { name: 'limit', type: 'number', desc: 'default 50, max 200' },
          { name: 'offset', type: 'number', desc: 'default 0, for pagination' },
        ]}
        example={`curl "https://wavewarz.info/api/public/battles?type=quick&limit=5"`}
        response={`{
  "updatedAt": "2026-07-18T11:32:08.026Z",
  "count": 5,
  "battles": [
    {
      "battleId": 1784343368,
      "type": "quick",
      "live": false,
      "winnerDecided": false,
      "winnerSide": null,
      "artist1": { "name": "STILL DEGEN", "wallet": "HqHj...vvS", "musicLink": "https://audius.co/...", "profilePictureUrl": null, "twitterHandle": null, "albumArtUrl": "https://...", "poolSol": 0.0004, "volumeSol": 0.0393 },
      "artist2": { "name": "I'm a Giant", "wallet": "JtcZ...7X", "musicLink": "https://audius.co/...", "profilePictureUrl": null, "twitterHandle": null, "albumArtUrl": "https://...", "poolSol": 0.0131, "volumeSol": 0.0246 },
      "factors": { "pollWinner": "artist2", "pollVotesArtist1": 1, "pollVotesArtist2": 4, "djWavyWinner": null, "djWavyReasoning": null },
      "imageUrl": "https://...",
      "createdAt": "2026-07-18T02:56:21.761769+00:00",
      "endsAt": "2026-07-18T03:05:02.761Z",
      "url": "https://wavewarz.info/battles/1784343368"
    }
  ]
}`}
      />

      <Endpoint
        id="battles-detail"
        method="GET"
        path="/api/public/battles/:id"
        summary={`Full detail for a single battle by battle_id, including computed artist earnings once a winner is decided (1% trading fee + settlement bonus split, per the immutable fee schedule). "factors" holds the breakdown behind the winner: for Quick Battles, the Poll (with vote counts) + Charts (larger pool — see artist1/artist2 poolSol) + DJ Wavy (AI judge) picks, 2 of 3 wins; for Main/Community Events, the Human Judge + X Poll + SOL vote picks, with factorSources saying where each came from: judging_panel (entered by the judge), x_poll (the public X poll; xPollUrl and xPollVotesArtist1/2 hold the poll), final_pool (the side with the bigger final SOL pool, on chain) or two_of_three (not recorded; worked out from the 2-of-3 rule against the official winner). Before 2026-07-22 only the final winner was saved, so those rounds carry rebuilt factors or null. Any factor can be null if it hasn't been recorded yet (or was a tie) — winnerSide is always the authoritative final result.`}
        example={`curl https://wavewarz.info/api/public/battles/1784343368`}
        response={`{
  "battleId": 1784343368,
  "type": "quick",
  "live": false,
  "winnerDecided": true,
  "winnerSide": "artist1",
  "factors": { "pollWinner": "artist1", "pollVotesArtist1": 5, "pollVotesArtist2": 2, "djWavyWinner": "artist1", "djWavyReasoning": "Stronger hook and better mix clarity in the second verse." },
  "artist1": { "name": "STILL DEGEN", "wallet": "...", "musicLink": "...", "poolSol": 1.2, "volumeSol": 3.4, "profilePictureUrl": null, "twitterHandle": "r3plic4nt206", "albumArtUrl": "https://..." },
  "artist2": { "name": "I'm a Giant", "wallet": "...", "musicLink": "...", "poolSol": 0.6, "volumeSol": 1.1, "profilePictureUrl": null, "twitterHandle": null, "albumArtUrl": "https://..." },
  "artistEarnings": {
    "artist1": { "tradingFeesSol": 0.034, "settlementBonusSol": 0.03, "totalSol": 0.064 },
    "artist2": { "tradingFeesSol": 0.011, "settlementBonusSol": 0.012, "totalSol": 0.023 }
  },
  "battleDurationSeconds": 521,
  "streamLink": null,
  "url": "https://wavewarz.info/battles/1784343368"
}`}
      />

      <Endpoint
        id="events"
        method="GET"
        path="/api/public/events"
        summary="Main Events grouped from individual rounds. A Main Event is typically 3 rounds (each its own battle_id from /api/public/battles) between the same two artists. Each round's winner is decided 2-of-3 (Human Judge + X Poll + SOL/Chart vote, entered by the WaveWarZ team through the admin judging panel). The EVENT winner is best-of-3: whoever wins the majority of rounds. Use this endpoint for the real event result — don't infer it from a single round's pool or volume. tie is true when a finished event ended level on rounds. Every round is judged and winnerSide is its result. breakdownRecorded is true when the judging panel saved all three factors (most rounds from 2026-07-22 on). Earlier rounds saved only the final result; their factors were rebuilt from the X poll and the chain where possible, and factorSources says where each came from (judging_panel, x_poll, final_pool, or two_of_three: worked out from the 2-of-3 rule against the official winner). A factor that could not be rebuilt is null. For judge or poll agreement stats, use only factors whose source is judging_panel or x_poll: a two_of_three value agrees with the winner by construction."
        params={[
          { name: 'subtype', type: 'string', desc: `"standard" | "charity" | "spotlight" | "prediction" — omit for all` },
          { name: 'live', type: 'boolean', desc: '"true" to return only events with a round currently live' },
          { name: 'artist', type: 'string', desc: 'one artist\'s events (same lookup as /api/public/artists/:id)' },
          { name: 'year', type: 'number', desc: 'e.g. 2026 — events that started that calendar year (UTC); or from / to (ISO dates)' },
          { name: 'limit', type: 'number', desc: 'default 50, max 200' },
          { name: 'offset', type: 'number', desc: 'default 0, for pagination (total gives the full count)' },
        ]}
        example={`curl "https://wavewarz.info/api/public/events?limit=1"`}
        response={`{
  "updatedAt": "2026-07-18T17:04:14.215Z",
  "count": 1,
  "events": [
    {
      "eventId": "event-1783899858",
      "eventSubtype": "standard",
      "live": false,
      "artist1": { "name": "R3plic4nT", "wallet": "HEB2...hVt", "profilePictureUrl": null, "twitterHandle": "r3plic4nt206" },
      "artist2": { "name": "Stormi", "wallet": "2J32...8bXp", "profilePictureUrl": null, "twitterHandle": "Stormiunleashed" },
      "roundsWon": { "artist1": 0, "artist2": 3 },
      "winnerSide": "artist2",
      "totalVolumeSol": 3.5622,
      "imageUrl": "https://...",
      "startedAt": "2026-07-12T23:44:53.15946+00:00",
      "endsAt": "2026-07-13T00:46:57.808Z",
      "rounds": [
        { "battleId": 1783899858, "roundNumber": 1, "winnerSide": "artist2", "artist1PoolSol": 0.0712, "artist2PoolSol": 0.3546, "artist1VolumeSol": 0.3655, "artist2VolumeSol": 0.36, "live": false, "url": "https://wavewarz.info/battles/1783899858", "humanJudgeWinner": null, "xPollWinner": null, "solVoteWinner": "artist2", "judgedAt": null, "breakdownRecorded": false, "factorSources": { "humanJudge": null, "xPoll": null, "solVote": "final_pool" }, "xPollUrl": null, "xPollVotesArtist1": null, "xPollVotesArtist2": null }
      ]
    }
  ]
}`}
      />

      <Endpoint
        id="artist-detail"
        method="GET"
        path="/api/public/artists/:id"
        summary="One artist's career record. :id can be an artist profile id, a wallet they battled from, their X or Audius handle (@ optional), an exact profile name, or an Audius handle from their Quick Battle song links. matchedBy says which one hit. Same numbers as the artist's page on wavewarz.info: all linked wallets are combined, Main Event wins and losses are counted per event (not per round), Quick Battle wins and losses are counted per song (a self-battle counts one win and one loss). Volume and earnings cover every battle the artist played, Community Battles included. Returns 404 if nothing matches and 409 with a candidates list if more than one artist does."
        params={[{ name: ':id', type: 'string', desc: 'profile id, wallet, X handle, Audius handle, or exact profile name' }]}
        example={`curl "https://wavewarz.info/api/public/artists/GeEkMyTh_ETH"`}
        response={`{
  "updatedAt": "2026-12-04T17:20:00.000Z",
  "matchedBy": "twitterHandle",
  "artist": {
    "profileId": "b2637018-...", "displayName": "Geek Myth",
    "wallet": "23oq...GmG", "wallets": ["23oq...GmG"],
    "twitterHandle": "GeEkMyTh_ETH", "audiusHandle": "geekmyth", "songAudiusHandles": ["geekmyth"],
    "profilePictureUrl": "https://unavatar.io/twitter/GeEkMyTh_ETH", "url": "https://wavewarz.info/artist/b2637018-..."
  },
  "record": {
    "wins": 45, "losses": 39,
    "mainEvent": { "wins": 5, "losses": 0, "rounds": 16 },
    "quickBattle": { "wins": 40, "losses": 39, "battles": 68 }
  },
  "volumeSol": 327.9751,
  "earnings": { "totalSol": 3.6455, "tradingFeesSol": 3.2962, "settlementBonusSol": 0.3493 },
  "battles": [
    { "battleId": 1795232393, "type": "quick", "createdAt": "2026-11-21T03:40:09.962903+00:00", "url": "https://wavewarz.info/battles/1795232393" }
  ]
}`}
      />

      <Endpoint
        id="lb-artists"
        method="GET"
        path="/api/public/leaderboards/artists"
        summary="Main Event artist rankings — wins/losses/draws counted per event (not per round), plus volume and automatic on-chain earnings. Official Main Events only: Benefit, spotlight and prediction battles don't count, and Quick Battles are not included (use /api/public/artists/:id or /api/public/leaderboards/songs). Same source of truth as the Artists leaderboard page. wallet is always an on-chain wallet; profileId identifies the artist (a sub-profile such as AI LUI shares the wallet it battles from)."
        params={[
          { name: 'limit', type: 'number', desc: 'default 100, max 500' },
          { name: 'year', type: 'number', desc: 'e.g. 2025 — only Main Events in that calendar year (UTC); or from / to (ISO dates). Default all-time.' },
        ]}
        example={`curl "https://wavewarz.info/api/public/leaderboards/artists?limit=10"`}
        response={`{
  "updatedAt": "2026-07-18T11:32:05.023Z",
  "count": 51,
  "artists": [
    {
      "wallet": "23oq...GmG",
      "name": "Geek Myth",
      "wins": 3, "losses": 0, "draws": 0,
      "totalVolumeSol": "39.3387", "totalVolumeUsd": "$2,949.22",
      "totalEarningsSol": "0.4752", "totalEarningsUsd": "$35.63",
      "winRate": 100, "battles": 3,
      "pfpUrl": null, "twitterHandle": "GeEkMyTh_ETH"
    }
  ]
}`}
      />

      <Endpoint
        id="lb-partners"
        method="GET"
        path="/api/public/leaderboards/partners"
        summary="Partner arenas: every registered arena other than WaveWarZ itself, ranked by battles, then SOL paid out. listingMode says where an arena's battles are kept: main (in the main index, so also in /battles and /stats), partner (read from chain into a separate list, never counted in WaveWarZ figures), off (nothing listed). paidOutSol is the settlement amount read from each battle account on chain. No volume is given for partner battles: a pool balance is not trading volume."
        params={[{ name: 'limit', type: 'number', desc: 'battles returned, default 100, max 500' }]}
        example={`curl "https://wavewarz.info/api/public/leaderboards/partners"`}
        response={`{
  "updatedAt": "2026-12-09T15:00:00.000Z",
  "count": 2,
  "arenas": [
    { "id": "songchainn", "name": "$ongChainn / WaveWarZ Africa", "home": "songchainn.xyz",
      "registered": "2026-10-10", "listingMode": "main",
      "battles": 19, "paidOutSol": 2.595244, "lastBattleAt": "2026-09-26T02:53:13.000Z" },
    { "id": "arena-demo", "name": "Arena demo", "home": "not public",
      "registered": "2026-10-16", "listingMode": "partner",
      "battles": 2, "paidOutSol": 0.035521, "lastBattleAt": "2026-11-01T16:25:49.000Z" }
  ],
  "battleCount": 21,
  "battles": [
    { "battleId": 1793550349, "operatorId": "arena-demo", "startedAt": "2026-11-01T16:25:49.000Z",
      "paidOutSol": 0.03453199, "settled": true, "source": "partner" }
  ]
}`}
      />

      <Endpoint
        id="lb-traders"
        method="GET"
        path="/api/public/leaderboards/traders"
        summary="Trader rankings by total SOL volume, with win rate and net P&L. Net P&L includes both mid-battle sells and real settlement claims (claimShares), parsed directly from on-chain vault transactions — not just recorded trade rows."
        params={[{ name: 'limit', type: 'number', desc: 'default 100, max 500' }]}
        example={`curl "https://wavewarz.info/api/public/leaderboards/traders?limit=10"`}
        response={`{
  "updatedAt": "2026-07-18T11:32:06.854Z",
  "solPriceUsd": 74.95,
  "count": 130,
  "traders": [
    {
      "wallet": "B97z...TSA",
      "totalVolumeSol": 46.85, "totalVolumeSolFmt": "46.8508", "totalVolumeUsd": "$3,511.47",
      "tradeCount": 448, "battleCount": 102,
      "wins": 69, "losses": 16, "winRate": 81.18,
      "netPnlSol": 2.398, "netPnlFmt": "2.3983", "netPnlUsd": "$179.76", "netPnlPositive": true
    }
  ]
}`}
      />

      <Endpoint
        id="lb-songs"
        method="GET"
        path="/api/public/leaderboards/songs"
        summary="Quick Battle song rankings, one row per unique Audius track (keyed by permalink, not the hand-typed battle title) aggregated across every battle it has appeared in."
        params={[
          { name: 'limit', type: 'number', desc: 'default 100, max 500' },
          { name: 'sort', type: 'string', desc: `"volume" (default) | "battles" | "winRate"` },
        ]}
        example={`curl "https://wavewarz.info/api/public/leaderboards/songs?sort=battles&limit=10"`}
        response={`{
  "updatedAt": "2026-07-18T11:32:07.820Z",
  "count": 797,
  "songs": [
    {
      "songTitle": "Fuck yo feelingZ",
      "artistName": "GodclouD",
      "musicLink": "https://audius.co/GodclouD/fuck-yo-feelingz",
      "genre": "Electronic",
      "artUrl": "https://...",
      "battles": 22, "wins": 16, "losses": 6, "winRate": 73,
      "totalVolumeSol": 8.6312, "totalUniqueTraders": 30,
      "lastPlayed": "2026-07-17T01:50:56.696344+00:00"
    }
  ]
}`}
      />

      <Endpoint
        id="calendar"
        method="GET"
        path="/api/public/calendar"
        summary="The schedule shown at wavewarz.info/calendar: the standing weekly shows (returned once each, with their weekdays, 0 = Sunday) and the dated events from today (Eastern) onward, soonest first. Times are Eastern."
        params={[{ name: 'limit', type: 'number', desc: 'max dated events, default 50, max 200' }]}
        example={`curl "https://wavewarz.info/api/public/calendar"`}
        response={`{
  "updatedAt": "2026-11-16T20:00:00.000Z",
  "today": "2026-11-16",
  "timezone": "America/New_York",
  "weekly": [
    { "key": "quick-battlez", "title": "Quick Battlez: X Space + Livestream", "description": "...", "event_type": "BATTLE", "event_time": "9:00 PM ET", "days": [1, 3, 5], "daysLabel": "Mon, Wed, Fri", "location_or_link": "https://x.com/wavewarz" }
  ],
  "count": 1,
  "events": [
    { "id": "...", "title": "...", "description": "...", "event_date": "2026-11-22", "event_time": "7:00 PM EST", "event_type": "BATTLE", "location_or_link": "https://...", "flyer_url": null, "is_featured": true }
  ]
}`}
      />

      <Endpoint
        id="wavezstation"
        method="GET"
        path="/api/public/wavezstation"
        summary="A pass-through of the song drops on wavezstation.com, newest first, for pages that cannot read WaveZStation's own feed from the browser. Nothing is stored on wavewarz.info and the numbers are WaveZStation's. stats covers every song in the feed. pool_total_usdc_wei is USDC with 6 decimals. Cached for 5 minutes; returns 502 if WaveZStation is unreachable."
        params={[{ name: 'limit', type: 'number', desc: 'default 50, max 200' }]}
        example={`curl "https://wavewarz.info/api/public/wavezstation?limit=5"`}
        response={`{
  "updatedAt": "2026-11-16T20:00:00.000Z",
  "source": "https://www.wavezstation.com/api/discover",
  "stats": { "songs": 37, "supporters": 237, "poolUsdc": 2891.46 },
  "count": 1,
  "songs": [
    { "id": "beef6af9-...", "title": "...", "artist": "...", "created_at": "2026-11-06T02:22:33.404473+00:00", "cover_image_url": "https://...", "supporter_count": 9, "pool_total_usdc_wei": "95000000", "url": "https://wavezstation.com/song/beef6af9-..." }
  ]
}`}
      />

      {/* Notes */}
      <section className="space-y-3">
        <h2 className="font-rajdhani text-2xl font-bold text-white">Notes for Agents & Developers</h2>
        <ul className="list-disc list-inside space-y-2 text-sm text-gray-300 pl-2">
          <li>All SOL amounts are plain numbers (not lamports). Multiply by <code className="text-[#7ec1fb]">solPriceUsd</code> where provided to convert to USD.</li>
          <li>&quot;Live&quot; means <code className="text-[#7ec1fb]">now &lt; created_at + battle_duration</code> — pure timer math, not a database status flag (status text is inconsistently cased across historical rows).</li>
          <li>WaveWarZ runs one battle at a time — expect at most one live battle across the whole platform.</li>
          <li>Don&apos;t confuse a <strong>round</strong> (one <code className="text-[#7ec1fb]">battle_id</code>, from <code className="text-[#7ec1fb]">/api/public/battles</code>) with a <strong>Main Event</strong> (best-of-3 rounds, from <code className="text-[#7ec1fb]">/api/public/events</code>) — an individual round&apos;s winner and the overall event winner are frequently different artists.</li>
          <li>In Quick Battles, <code className="text-[#7ec1fb]">artist1</code> / <code className="text-[#7ec1fb]">artist2</code> fields hold <strong>song titles</strong>, not artist names — check <code className="text-[#7ec1fb]">musicLink</code> for the Audius track and the song leaderboard&apos;s <code className="text-[#7ec1fb]">artistName</code> field for the actual performer.</li>
          <li>Traders do not receive automatic payouts — they must manually claim. <code className="text-[#7ec1fb]">netPnlSol</code> in the trader leaderboard already accounts for real on-chain claims, not just recorded buy/sell rows.</li>
          <li>Responses are cached 30–60s server-side (<code className="text-[#7ec1fb]">Cache-Control</code> header) — safe to poll every 30s from a live UI.</li>
          <li>No rate limit is currently enforced, but please cache client-side rather than polling faster than the cache TTL.</li>
        </ul>
      </section>

      <section className="space-y-2 pt-4 border-t border-border">
        <p className="text-xs text-muted-foreground">
          Questions or want a new field/endpoint added? Reach out to the WaveWarZ team on{' '}
          <a href="https://x.com/wavewarz_" target="_blank" rel="noopener noreferrer" className="text-[#7ec1fb] hover:text-white transition-colors">X</a>.
        </p>
      </section>
    </div>
  )
}
