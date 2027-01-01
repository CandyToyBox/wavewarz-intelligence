// Song ranking, shared by the Songs board (songs/SongChartsClient.tsx) and the leaderboards landing page.
// Pure functions only: no 'use client', no React, so a server component can import them safely.

import { addResult, emptyTally, winRateOf, type SongResult } from '@/lib/quick-battle-outcome'

export type SongBattle = {
  battleId: number
  pool1: number      // this song's pool (SOL)
  pool2: number      // opponent's pool (SOL)
  volume1: number    // this song's trading volume (SOL)
  durationSeconds: number
  createdAt: string
  uniqueTraders: number
  result: SongResult
}

export type SongData = {
  key: string
  songTitle: string
  musicLink: string | null
  handle: string | null
  artUrl: string | null
  genre: string | null
  artistName: string | null
  battles: SongBattle[]
}

export type Period   = 'today' | 'week' | 'month' | 'all'
export type Category = 'trending' | 'played' | 'volume' | 'traders' | 'genre'

export type RankedSong = SongData & {
  wins: number
  losses: number
  ties: number       // nobody reached 2 of 3; not a win or a loss
  noResults: number  // never finalized; not a win or a loss
  v1Wins: number   // charts-only era wins
  v2Wins: number   // Poll + Charts + DJ Wavy era wins
  totalBattles: number
  winRate: number
  totalVolume: number
  totalUniqueTraders: number
  trendingScore: number
  lastPlayed: string | null
}

// V2 winner system: Poll + Charts (SOL) + DJ Wavy AI Judge (2/3 wins)
// V1 was charts-only. Cutoff: March 10, 2026 YouTube livestream launch.
const V2_QB_LAUNCH = new Date('2026-03-10T00:00:00')
export const isV2Battle = (b: SongBattle) => new Date(b.createdAt) >= V2_QB_LAUNCH

// ── Trending score formula ───────────────────────────────────────────────────
// score = velocity × competitiveness × recency_decay × engagement_boost
// Higher = hotter. Sums across all of a song's battles in the period.
//
// Recency decay is skipped for the "all" period: with a ~24h half-life,
// battles older than a few days round to ~0 contribution, so applying it
// across a song's entire history just reduces "All Time" to "last couple
// days" and buries songs with real all-time volume/records behind whatever
// battled most recently.

export function battleTrendingScore(b: SongBattle, period: Period): number {
  const totalSol    = b.pool1 + b.pool2
  const durationMin = Math.max(b.durationSeconds / 60, 1)
  const velocity    = totalSol / durationMin

  const totalPool        = b.pool1 + b.pool2
  const competitiveness  = totalPool > 0
    ? 1 + (1 - Math.abs(b.pool1 - b.pool2) / totalPool) * 0.5
    : 1

  let recency = 1
  if (period !== 'all') {
    const hoursOld = (Date.now() - new Date(b.createdAt).getTime()) / 3_600_000
    recency = 1 / Math.pow(1 + hoursOld / 24, 1.5)
  }

  const engagement = 1 + Math.min(b.uniqueTraders / 100, 0.3)

  return velocity * competitiveness * recency * engagement
}

/** "21W 6L 3T". Ties only show when there are some, and no-results are left off. */
export function recordText(s: { wins: number; losses: number; ties: number }): string {
  return `${s.wins}W ${s.losses}L${s.ties > 0 ? ` ${s.ties}T` : ''}`
}

// ── Helpers ──────────────────────────────────────────────────────────────────

export function cutoffMs(period: Period): number {
  const DAY = 86_400_000
  return period === 'today' ? Date.now() - DAY
    : period === 'week'  ? Date.now() - 7  * DAY
    : period === 'month' ? Date.now() - 30 * DAY
    : 0
}

export function filterBattles(battles: SongBattle[], period: Period): SongBattle[] {
  const cutoff = cutoffMs(period)
  return cutoff === 0 ? battles : battles.filter(b => new Date(b.createdAt).getTime() >= cutoff)
}

export function aggregateSong(song: SongData, period: Period): RankedSong | null {
  const fb = filterBattles(song.battles, period)
  if (fb.length === 0) return null
  const tally   = emptyTally()
  for (const b of fb) addResult(tally, b.result)
  const v1Wins  = fb.filter(b => b.result === 'win' && !isV2Battle(b)).length
  const v2Wins  = fb.filter(b => b.result === 'win' && isV2Battle(b)).length
  const volume  = fb.reduce((s, b) => s + b.volume1, 0)
  const traders = fb.reduce((s, b) => s + b.uniqueTraders, 0)
  const score   = fb.reduce((s, b) => s + battleTrendingScore(b, period), 0)
  // battles already sorted newest-first from server
  const lastPlayed = fb[0]?.createdAt ?? null
  return {
    ...song,
    ...tally, v1Wins, v2Wins,
    totalBattles: fb.length,
    winRate: winRateOf(tally) ?? 0,
    totalVolume: volume,
    totalUniqueTraders: traders,
    trendingScore: score,
    lastPlayed,
  }
}

export function relativeHeat(score: number, max: number): number {
  return max > 0 ? Math.round((score / max) * 100) : 0
}

export function timeAgo(iso: string | null): string {
  if (!iso) return ''
  const diff = Date.now() - new Date(iso).getTime()
  const h = Math.floor(diff / 3_600_000)
  const d = Math.floor(h / 24)
  if (d > 0) return `${d}d ago`
  if (h > 0) return `${h}h ago`
  return 'just now'
}

export function formatSolShort(sol: number): string {
  if (sol >= 1000) return `${(sol / 1000).toFixed(1)}K`
  if (sol >= 1)    return sol.toFixed(2)
  return sol.toFixed(4)
}

// One ranking, used by the Songs board and the leaderboards landing page so the two can never drift.
export function rankSongs(songs: SongData[], category: Category, period: Period): { rankedSongs: RankedSong[]; maxScore: number } {
  const aggregated = songs
    .map(s => aggregateSong(s, period))
    .filter((s): s is RankedSong => s !== null)
  let sorted: RankedSong[]
  switch (category) {
    case 'played':  sorted = [...aggregated].sort((a, b) => b.totalBattles   - a.totalBattles); break
    case 'volume':  sorted = [...aggregated].sort((a, b) => b.totalVolume    - a.totalVolume);  break
    case 'traders': sorted = [...aggregated].sort((a, b) => b.totalUniqueTraders - a.totalUniqueTraders); break
    case 'genre':   sorted = [...aggregated].sort((a, b) => b.wins - a.wins || b.totalVolume - a.totalVolume); break
    default:        sorted = [...aggregated].sort((a, b) => b.trendingScore  - a.trendingScore)
  }
  return { rankedSongs: sorted, maxScore: sorted[0]?.trendingScore ?? 0 }
}
