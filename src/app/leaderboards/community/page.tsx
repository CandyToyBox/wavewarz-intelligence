import { solToUsd } from '@/lib/coingecko'
import { getCommunityLeaderboard } from '@/lib/leaderboards/community'
import { formatSol } from '@/lib/wavewarz-math'
import { LeaderboardNav } from '@/app/leaderboards/leaderboard-nav'
import { RankPanel, RankRow, RankEmpty } from '@/components/rank-list'
import { RANK_ICONS } from '@/components/rank-icons'
import { BoardHead, BoardFigure } from '@/app/leaderboards/board-head'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Community Rankings',
  description: 'Community battle competitors ranked by wins, volume, and win rate.',
}

export default async function CommunityLeaderboardPage() {
  const { rows, solPrice } = await getCommunityLeaderboard()

  return (
    <div className="space-y-6">
      <LeaderboardNav />

      <BoardHead k="community" aside={<BoardFigure label="Ranked" value={rows.length} unit={rows.length === 1 ? 'competitor' : 'competitors'} />}>
        Ranked by wins, then total SOL volume. Battle artwork shown per entry.
      </BoardHead>

      <RankPanel icon={RANK_ICONS.community} title="Top community competitors" sub="Community battles · most wins">
        {rows.map((c, i) => (
          <RankRow
            key={c.wallet}
            rank={i + 1}
            art={c.imageUrl}
            href={`/artist/${c.wallet}`}
            title={c.name}
            sub={`${c.wins}W ${c.losses}L · ${c.winRate}% win rate · ${c.wallet.slice(0, 4)}…${c.wallet.slice(-4)}`}
            extras={[{ k: 'Traded', v: `${formatSol(c.totalVolume)} SOL` }, { k: 'USD', v: solToUsd(c.totalVolume, solPrice) }]}
            stat={`${c.battles} ${c.battles === 1 ? 'battle' : 'battles'}`}
            small="Played"
          />
        ))}
        {rows.length === 0 && <RankEmpty>No community battle data yet.</RankEmpty>}
      </RankPanel>
    </div>
  )
}
