// The WaveWarZ team do not appear on the Clippers board. Candy asked for this on 2026-12-09:
// Candy (Samantha Kinney), Zaal and Hurric4n3Ike are left off the roster, on the board and on the leaderboards landing.
// Matched by Telegram id, plus by name so a team member who joins later is also left off.
const TEAM_TELEGRAM_IDS = new Set<number>([
  5350569380, // Samantha Kinney (Candy)
  6854060124, // Hurric4n3Ike
])
const TEAM_NAME = /\b(samantha\s+kinney|candy\s*toy\s*box|zaal|hurric4n3ike)\b/i

export function isTeamClipper(r: { telegram_id: unknown; telegram_name: unknown; artist_name: unknown }): boolean {
  return TEAM_TELEGRAM_IDS.has(Number(r.telegram_id)) ||
    TEAM_NAME.test(`${String(r.telegram_name ?? '')} ${String(r.artist_name ?? '')}`)
}
