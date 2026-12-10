'use client'

import { useState, useMemo } from 'react'
import { RankPanel, RankEmpty, RANK_ICONS } from '@/components/rank-list'
import { LeaderboardNav } from '@/app/leaderboards/leaderboard-nav'
import { BoardHead, BoardFigure } from '@/app/leaderboards/board-head'
import { OutboundLink } from '@/components/outbound-link'
import { formatSolShort, rankSongs, type SongData, type SongBattle, type Period, type Category, type RankedSong } from '@/lib/leaderboards/song-rank'
import { songRow } from './song-row'

// ── Types ────────────────────────────────────────────────────────────────────

export type { SongData, SongBattle }

// ── Constants ────────────────────────────────────────────────────────────────

const PERIOD_LABELS: Record<Period, string> = { today: 'Today', week: 'This week', month: 'This month', all: 'All time' }
// Plain names that say what the list is sorted by; the hint is the button's tooltip and screen-reader description.
const CATEGORIES: { key: Category; label: string; hint: string }[] = [
  { key: 'trending', label: 'Trending', hint: 'Songs with the most action lately: trading, close battles and traders' },
  { key: 'played', label: 'Most battles', hint: 'Songs that played the most Quick Battles' },
  { key: 'volume', label: 'Most SOL traded', hint: 'Songs with the most SOL traded on them' },
  { key: 'traders', label: 'Most traders', hint: 'Songs the most different people traded on' },
  { key: 'genre', label: 'By genre', hint: 'Top songs in each genre' },
]
const PAGE_SIZE = 25

const SUBTITLE: Record<Exclude<Category, 'genre'>, string> = {
  trending: 'trending',
  volume: 'most SOL traded',
  traders: 'most traders',
  played: 'most battles',
}

// ── Main chart table ─────────────────────────────────────────────────────────

function ChartTable({ songs, category, period, maxScore, page, onPageChange, controls }: {
  songs: RankedSong[]
  category: Exclude<Category, 'genre'>
  period: Period
  maxScore: number
  page: number
  onPageChange: (p: number) => void
  controls: React.ReactNode
}) {
  const totalPages = Math.max(1, Math.ceil(songs.length / PAGE_SIZE))
  const start = (page - 1) * PAGE_SIZE
  const pageSongs = songs.slice(start, start + PAGE_SIZE)
  const count = `${songs.length.toLocaleString('en-US')} ${songs.length === 1 ? 'song' : 'songs'} · ${PERIOD_LABELS[period].toLowerCase()} · ${SUBTITLE[category]}`

  return (
    <div className="space-y-3">
      <RankPanel icon={RANK_ICONS.songs} title="Top songs" sub={count} tools={controls}>
        {pageSongs.map((song, i) => songRow(song, start + i + 1, category, maxScore))}
        {pageSongs.length === 0 && <RankEmpty>No Quick Battles {period === 'today' ? 'today' : `in ${PERIOD_LABELS[period].toLowerCase()}`} yet. Try a longer time.</RankEmpty>}
      </RankPanel>

      {totalPages > 1 && (
        <nav className="ww-pager" aria-label="Pages">
          <button type="button" className="ww-chip" onClick={() => onPageChange(page - 1)} disabled={page === 1}>Previous</button>
          <span>Page {page} of {totalPages}</span>
          <button type="button" className="ww-chip" onClick={() => onPageChange(page + 1)} disabled={page === totalPages}>Next</button>
        </nav>
      )}
    </div>
  )
}

// ── Genre view: one panel per genre, top five songs each ────────────────────

function GenreView({ songs, controls }: { songs: RankedSong[]; controls: React.ReactNode }) {
  const grouped = useMemo(() => {
    const map = new Map<string, RankedSong[]>()
    for (const s of songs) {
      const g = s.genre ?? 'Other'
      if (!map.has(g)) map.set(g, [])
      map.get(g)!.push(s)
    }
    for (const [, arr] of map) arr.sort((a, b) => b.wins - a.wins || b.totalVolume - a.totalVolume)
    return [...map.entries()].sort((a, b) => b[1].reduce((s, x) => s + x.totalVolume, 0) - a[1].reduce((s, x) => s + x.totalVolume, 0))
  }, [songs])

  return (
    <div className="space-y-5">
      <RankPanel icon={RANK_ICONS.songs} title="Top songs by genre" sub={`${grouped.length} ${grouped.length === 1 ? 'genre' : 'genres'} · genre comes from Audius`} tools={controls}>
        {grouped.length === 0 && <RankEmpty>No songs with a genre in this time yet. Try a longer time.</RankEmpty>}
      </RankPanel>
      {grouped.map(([genre, list]) => (
        <RankPanel key={genre} icon={RANK_ICONS.songs} title={genre}
          sub={`${list.length} ${list.length === 1 ? 'song' : 'songs'} · ${formatSolShort(list.reduce((s, x) => s + x.totalVolume, 0))} SOL traded`}>
          {list.slice(0, 5).map((song, i) => songRow(song, i + 1, 'genre', 0))}
        </RankPanel>
      ))}
    </div>
  )
}

// ── How songs win (closed by default) ───────────────────────────────────────

function HowItWorks() {
  return (
    <details className="ww-explain">
      <summary>How songs win, and what the numbers mean</summary>
      <div>
        <p><b>Who wins a Quick Battle.</b> Since March 10, 2026 a song needs 2 of 3: the live listener poll, the charts (the bigger SOL pool) and DJ Wavy&apos;s verdict. Before that date the bigger pool alone decided it. Older records count the same way they were called at the time.</p>
        <p><b>Trending and Heat.</b> Trending ranks songs by recent action: SOL traded per minute, how close the battle was, how many people traded, and how recent it was. Heat is that score next to the top song in the list, which is 100.</p>
        <p><b>Traded.</b> SOL traded on the song across its battles. Every trade pays the artist 1%.</p>
        <p className="ww-explain-cta">
          Want DJ Wavy&apos;s take on your own track?{' '}
          <OutboundLink href="https://www.wavewarz.com/audius/search" target="_blank" rel="noreferrer">Get a DJ Wavy Breakdown</OutboundLink>
        </p>
      </div>
    </details>
  )
}

// ── Root client component ─────────────────────────────────────────────────────

export default function SongChartsClient({ songs }: { songs: SongData[] }) {
  const [period,   setPeriod]   = useState<Period>('week')
  const [category, setCategory] = useState<Category>('trending')
  const [page,     setPage]     = useState(1)


  const { rankedSongs, maxScore } = useMemo(() => rankSongs(songs, category, period), [songs, period, category])

  // One row of controls, inside the panel it changes: what to rank by, and over what time.
  const controls = (
    <div className="ww-sortbar">
      <div className="ww-seg" role="group" aria-label="Rank songs by">
        {CATEGORIES.map(c => (
          <button key={c.key} type="button" aria-pressed={category === c.key} title={c.hint} onClick={() => { setCategory(c.key); setPage(1) }}>{c.label}</button>
        ))}
      </div>
      <label className="ww-when">
        <span className="sr-only">Time</span>
        <select value={period} onChange={e => { setPeriod(e.target.value as Period); setPage(1) }}>
          {(Object.keys(PERIOD_LABELS) as Period[]).map(p => <option key={p} value={p}>{PERIOD_LABELS[p]}</option>)}
        </select>
      </label>
    </div>
  )

  return (
    <div className="space-y-6">
      <LeaderboardNav />

      <BoardHead k="songs" aside={<BoardFigure label="Charted" value={songs.length} unit={songs.length === 1 ? 'song' : 'songs'} />}>
        Every song that has played a Quick Battle. Tap a song to listen on Audius.
      </BoardHead>

      {category === 'genre'
        ? <GenreView songs={rankedSongs} controls={controls} />
        : <ChartTable songs={rankedSongs} category={category} period={period} maxScore={maxScore} page={page} onPageChange={setPage} controls={controls} />}

      <HowItWorks />
    </div>
  )
}
