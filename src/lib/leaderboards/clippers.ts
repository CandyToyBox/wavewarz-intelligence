import { createClient } from '@/lib/supabase/server'
import { isTeamClipper } from '@/lib/leaderboards/team-clippers'
import type { ClipperRowClient } from '@/app/leaderboards/clippers/clipper-table'

// Clipper leaderboard rows, shared by the Clippers board and the leaderboards landing page.
export async function getClipperLeaderboard() {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('clipper_profiles')
    .select('*')
    .order('points', { ascending: false })

  if (error || !data) return { rows: [] }

  const rows: ClipperRowClient[] = data.filter(r => !isTeamClipper(r)).map(r => {
    const submitted  = (r.clips_submitted as number) ?? 0
    const approved   = (r.clips_approved as number) ?? 0
    const posted     = (r.clips_posted as number) ?? 0
    const battles    = (r.total_battles as number) ?? 0
    const won        = (r.battles_won as number) ?? 0
    const battleWinRate = battles > 0 ? Math.round(won / battles * 100) : 0
    const approvalRate  = submitted > 0 ? `${Math.round(approved / submitted * 100)}%` : '—'

    // Display name: prefer artist_name (if they battle) → telegram_name
    const displayName =
      (r.is_artist && r.artist_name ? r.artist_name as string : null) ??
      (r.telegram_name as string) ??
      `User ${r.telegram_id}`

    return {
      telegramId:     r.telegram_id as number,
      displayName,
      pfpUrl:         (r.profile_picture_url as string | null) ?? null,
      points:         (r.points as number) ?? 0,
      clipsSubmitted: submitted,
      clipsApproved:  approved,
      clipsPosted:    posted,
      totalUpvotes:   (r.total_upvotes as number) ?? 0,
      approvalRate,
      isArtist:       Boolean(r.is_artist),
      artistName:     (r.artist_name as string | null) ?? null,
      solWallet:      (r.sol_wallet as string | null) ?? null,
      totalBattles:   battles,
      battlesWon:     won,
      battleWinRate,
      mainBattles:    (r.main_battles as number) ?? 0,
      mainWins:       (r.main_wins as number) ?? 0,
    }
  })

  return { rows }
}
