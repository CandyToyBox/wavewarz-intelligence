import Link from 'next/link'
import type { CSSProperties, ReactNode } from 'react'
import type { Metadata } from 'next'
import { RANK_ICONS } from '@/components/rank-icons'
import { RankPanel, RankRow, RankEmpty } from '@/components/rank-list'
import { formatSol } from '@/lib/wavewarz-math'
import { solToUsd } from '@/lib/coingecko'
import { getArtistLeaderboard } from '@/lib/leaderboards/artists'
import { getSongLeaderboard } from '@/lib/leaderboards/songs'
import { getTraderLeaderboard } from '@/lib/leaderboards/traders'
import { getCommunityLeaderboard } from '@/lib/leaderboards/community'
import { getClipperLeaderboard } from '@/lib/leaderboards/clippers'
import { getGlobalStats } from '@/lib/global-stats'
import { getLiveSolPrice } from '@/lib/coingecko'
import { PlatformStats } from '@/components/platform-stats'
import { DjWavyCard } from '@/components/dj-wavy-card'
import { rankSongs } from '@/lib/leaderboards/song-rank'
import { songRow } from './songs/song-row'
import { BOARDS, board, type BoardKey } from './boards'

export const metadata: Metadata = {
  title: 'Leaderboards',
  description: 'The top five of every WaveWarZ leaderboard: artists, songs, community, traders and clippers.',
}

const TOP = 5

// One board's slice of the page. A board that fails to load shows a line instead of taking the page down.
async function load<T>(run: () => Promise<T>): Promise<T | null> {
  try { return await run() } catch { return null }
}

// "All rankings" link, shown in each panel's header. The board's colour comes from boards.ts.
function More({ k }: { k: BoardKey }) {
  const b = board(k)
  return (
    <Link href={b.href} className="ww-chip ww-hub-more" style={{ '--acc': b.accent } as CSSProperties} aria-label={`All ${b.tab.toLowerCase()} rankings`}>
      All rankings <span aria-hidden="true">→</span>
    </Link>
  )
}

function Unavailable() {
  return <RankEmpty>This board could not load right now. Open it from the link above to try again.</RankEmpty>
}

// Hub: the top five of each board, in the same panels the boards themselves use.
// Every row comes from the same function its own board page calls, so the numbers cannot drift.
export default async function LeaderboardsHub() {
  const [artists, songs, community, traders, clippers, stats, solPrice] = await Promise.all([
    load(getArtistLeaderboard),
    load(getSongLeaderboard),
    load(getCommunityLeaderboard),
    load(getTraderLeaderboard),
    load(getClipperLeaderboard),
    load(getGlobalStats),
    getLiveSolPrice().catch(() => 0),
  ])

  const panels: Partial<Record<BoardKey, ReactNode>> = {
    artists: (
      <RankPanel key="artists" icon={RANK_ICONS.artists} title="Top artists" sub="Main Events · most wins" aside={<More k="artists" />}>
        {!artists ? <Unavailable /> : artists.rows.slice(0, TOP).map((a, i) => {
          const pic = a.pfpUrl ?? (a.twitterHandle ? `https://unavatar.io/twitter/${a.twitterHandle}` : null)
          const record = `${a.wins}W ${a.losses}L${a.draws > 0 ? ` ${a.draws}D` : ''}`
          return (
            <RankRow
              key={a.wallet} rank={i + 1} art={pic} href={`/artist/${a.wallet}`} title={a.name}
              sub={`${record} · ${a.winRate}% win rate · ${a.battles} ${a.battles === 1 ? 'event' : 'events'}`}
              extras={[{ k: 'Traded', v: `${a.totalVolumeSol} SOL` }]}
              stat={`${a.totalEarningsSol} SOL`} small="Earned"
            />
          )
        })}
        {artists && artists.rows.length === 0 && <RankEmpty>No Main Event data yet.</RankEmpty>}
      </RankPanel>
    ),
    songs: (
      <RankPanel key="songs" icon={RANK_ICONS.songs} title="Top songs" sub="Quick Battles · trending this week" aside={<More k="songs" />}>
        {!songs ? <Unavailable /> : (() => {
          const { rankedSongs, maxScore } = rankSongs(songs.songs, 'trending', 'week')
          return rankedSongs.length === 0
            ? <RankEmpty>No Quick Battles this week yet. Open the board for a longer time.</RankEmpty>
            : rankedSongs.slice(0, TOP).map((s, i) => songRow(s, i + 1, 'trending', maxScore))
        })()}
      </RankPanel>
    ),
    community: (
      <RankPanel key="community" icon={RANK_ICONS.community} title="Top community competitors" sub="Community battles · most wins" aside={<More k="community" />}>
        {!community ? <Unavailable /> : community.rows.slice(0, TOP).map((c, i) => (
          <RankRow
            key={c.wallet} rank={i + 1} art={c.imageUrl} href={`/artist/${c.wallet}`} title={c.name}
            sub={`${c.wins}W ${c.losses}L · ${c.winRate}% win rate · ${c.wallet.slice(0, 4)}…${c.wallet.slice(-4)}`}
            extras={[{ k: 'Traded', v: `${formatSol(c.totalVolume)} SOL` }, { k: 'USD', v: solToUsd(c.totalVolume, community.solPrice) }]}
            stat={`${c.battles} ${c.battles === 1 ? 'battle' : 'battles'}`} small="Played"
          />
        ))}
        {community && community.rows.length === 0 && <RankEmpty>No community battle data yet.</RankEmpty>}
      </RankPanel>
    ),
    traders: (
      <RankPanel key="traders" icon={RANK_ICONS.traders} title="Top traders" sub="All battles · most SOL traded" aside={<More k="traders" />}>
        {!traders ? <Unavailable /> : traders.rows.slice(0, TOP).map((r, i) => (
          <RankRow
            key={r.wallet} rank={i + 1} art={null} href={`/trader/${r.wallet}`}
            title={<span className="font-mono">{r.wallet.slice(0, 6)}…{r.wallet.slice(-4)}</span>}
            sub={`${r.tradeCount} trades · ${r.battleCount} battles · ${r.wins + r.losses > 0 ? `backed the winner ${r.wins} of ${r.wins + r.losses}` : 'no settled battles'}`}
            extras={[{ k: 'Net SOL', v: !r.dataComplete ? 'unverified' : r.netPnlSol !== 0 ? `${r.netPnlPositive ? '+' : '-'}${r.netPnlFmt}` : '—' }]}
            stat={`${r.totalVolumeSolFmt} SOL`} small="Traded"
          />
        ))}
        {traders && traders.rows.length === 0 && <RankEmpty>No trade data yet.</RankEmpty>}
      </RankPanel>
    ),
    clippers: (
      <RankPanel key="clippers" icon={RANK_ICONS.clippers} title="Top clippers" sub="Community clips · most points" aside={<More k="clippers" />}>
        {!clippers ? <Unavailable /> : clippers.rows.slice(0, TOP).map((r, i) => (
          <RankRow
            key={r.telegramId} rank={i + 1} art={r.pfpUrl} href={`/contributor/${r.telegramId}`} title={r.displayName}
            sub={`${r.isArtist && r.artistName ? `Artist · ${r.artistName}` : r.solWallet ? `${r.solWallet.slice(0, 4)}…${r.solWallet.slice(-4)}` : 'No wallet linked'}${r.isArtist && r.totalBattles > 0 ? ` · ${r.battlesWon}W ${r.totalBattles - r.battlesWon}L` : ''}`}
            extras={[{ k: 'Sent · OK · Posted', v: `${r.clipsSubmitted} · ${r.clipsApproved} · ${r.clipsPosted}` }, { k: 'Approved', v: r.approvalRate }]}
            stat={r.points.toLocaleString('en-US')} small="Points"
          />
        ))}
        {clippers && clippers.rows.length === 0 && <RankEmpty>No clipper data yet.</RankEmpty>}
      </RankPanel>
    ),
  }

  return (
    <div className="space-y-8">
      <header className="ww-bh" style={{ '--acc': '#95fe7c' } as CSSProperties}>
        <div className="ww-bh-main">
          <p className="ww-bh-k"><i aria-hidden="true" />WaveWarZ Statz</p>
          <h1><span>Leader</span>boards</h1>
          <p className="ww-bh-d">Platform totals and DJ Wavy, then the top five of every board. Open a board for the full list. All stats derived from onchain data. Test battles and charity events excluded.</p>
        </div>
      </header>

      {stats && <PlatformStats stats={stats} solPrice={solPrice} />}

      <DjWavyCard />

      <div className="ww-hub-panels">
        {BOARDS.map(b => panels[b.key])}
      </div>

      <section className="ww-note" style={{ '--acc': board('partners').accent } as CSSProperties}>
        <p className="ww-bh-k"><i aria-hidden="true" />Partner Arenas</p>
        <p>
          For the WaveWarZ protocol, which will be open to every platform when it goes live.{' '}
          <Link href="/leaderboards/partners" className="underline text-white">See the partner board and join the beta list</Link>
        </p>
      </section>
    </div>
  )
}
