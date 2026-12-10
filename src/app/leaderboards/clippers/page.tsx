import { getClipperLeaderboard } from '@/lib/leaderboards/clippers'
import { ClipperTable } from './clipper-table'
import { LeaderboardNav } from '@/app/leaderboards/leaderboard-nav'
import { BoardHead } from '@/app/leaderboards/board-head'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Clipper Rankings',
  description: 'Community clip contributors ranked by submissions, approvals, and points. Many are also WaveWarZ battle artists.',
}

export default async function ClipperLeaderboardPage() {
  const { rows } = await getClipperLeaderboard()

  const artistCount   = rows.filter(r => r.isArtist).length
  const totalPosted   = rows.reduce((s, r) => s + r.clipsPosted, 0)
  const totalSubmitted = rows.reduce((s, r) => s + r.clipsSubmitted, 0)

  return (
    <div className="space-y-6">

      <LeaderboardNav />

      <BoardHead k="clippers">
        Ranked by points. Contributors earn points for every clip submitted, approved, and posted.
        {artistCount > 0 && (artistCount === 1 ? ` 1 contributor is also an active WaveWarZ battle artist.` : ` ${artistCount} contributors are also active WaveWarZ battle artists.`)}
      </BoardHead>

      {/* Quick stats */}
      {rows.length > 0 && (
        <div className="ww-tiles">
          <div><b style={{ color: '#e5c25a' }}>{rows.length}</b><small>Contributors</small></div>
          <div><b style={{ color: '#7ec1fb' }}>{totalSubmitted}</b><small>Clips submitted</small></div>
          <div><b style={{ color: '#95fe7c' }}>{totalPosted}</b><small>Posted to socials</small></div>
        </div>
      )}

      <ClipperTable rows={rows} />
    </div>
  )
}
