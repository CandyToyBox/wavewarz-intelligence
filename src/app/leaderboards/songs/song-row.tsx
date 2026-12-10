// One row of the song chart. A plain module (no 'use client'): it only renders the RankRow client component,
// so the Songs board and the landing page can both use it.
import { RankRow } from '@/components/rank-list'
import { relativeHeat, timeAgo, formatSolShort, type RankedSong, type Category } from '@/lib/leaderboards/song-rank'

export function songRow(song: RankedSong, rank: number, category: Category, maxScore: number) {
  const heat = relativeHeat(song.trendingScore, maxScore)
  const sub = [song.handle ? `@${song.handle}` : null, song.genre, `last played ${timeAgo(song.lastPlayed)}`].filter(Boolean).join(' · ')
  const record = { k: 'Record', v: `${song.wins}W ${song.losses}L` }
  const traded = { k: 'Traded', v: `${formatSolShort(song.totalVolume)} SOL` }
  const [stat, small, extras] =
    category === 'volume' ? [`${formatSolShort(song.totalVolume)} SOL`, 'Traded', [record]]
    : category === 'traders' ? [song.totalUniqueTraders.toLocaleString('en-US'), 'Traders', [record, traded]]
    : category === 'played' ? [`${song.totalBattles}`, song.totalBattles === 1 ? 'Battle' : 'Battles', [record, traded]]
    : category === 'genre' ? [`${song.wins}W ${song.losses}L`, 'Record', [traded]]
    : [`${song.wins} ${song.wins === 1 ? 'win' : 'wins'}`, `${Math.round(song.winRate)}% win rate`, [{ k: 'Heat', v: String(heat) }, traded]]
  return (
    <RankRow key={song.key} rank={rank} art={song.artUrl} cover href={song.musicLink ?? undefined} external
      title={song.songTitle} sub={sub} extras={extras} stat={stat} small={small} />
  )
}
