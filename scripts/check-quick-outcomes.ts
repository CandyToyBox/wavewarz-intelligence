/**
 * Read-only check of the Quick Battle result rule (src/lib/quick-battle-outcome.ts)
 * against every battle in the database. Changes nothing. Exits 1 if a rule breaks.
 *
 *   npx tsx scripts/check-quick-outcomes.ts
 */
import * as fs from 'fs'
import { createClient } from '@supabase/supabase-js'
import { quickOutcome, sideResult, emptyTally, addResult, TIES_RECORDED_SINCE, QUICK_OUTCOME_COLUMNS, resultPending, type QuickOutcome, type QuickOutcomeInput } from '../src/lib/quick-battle-outcome'

for (const line of fs.readFileSync('.env.local', 'utf8').split('\n')) {
  const i = line.indexOf('=')
  if (i > 0 && !line.startsWith('#')) process.env[line.slice(0, i).trim()] ??= line.slice(i + 1).trim().replace(/^["']|["']$/g, '')
}
type Row = QuickOutcomeInput & { battle_id: number; quick_battles_overall_winner: string | null; artist1_music_link: string | null; artist2_music_link: string | null }

async function main() {
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)
  const rows: Row[] = []
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from('battles')
      .select(`battle_id,quick_battles_overall_winner,artist1_music_link,artist2_music_link,${QUICK_OUTCOME_COLUMNS}`)
      .eq('is_quick_battle', true).eq('is_test_battle', false).order('battle_id').range(from, from + 999)
    if (error) throw error
    rows.push(...(data as unknown as Row[]))
    if (!data || data.length < 1000) break
  }

  const fails: string[] = []
  const counts: Record<QuickOutcome, number> = { a: 0, b: 0, tie: 0, none: 0 }
  let changedWinner = 0
  const apork = emptyTally()
  for (const b of rows) {
    const now = quickOutcome(b)
    counts[now]++
    const before = b.winner_decided && b.winner_artist_a !== null ? (Number(b.winner_artist_a) === 1 ? 'a' : 'b')
      : Number(b.artist1_pool ?? 0) >= Number(b.artist2_pool ?? 0) ? 'a' : 'b'
    if (now === 'a' || now === 'b') { if (now !== before) { changedWinner++; fails.push(`${b.battle_id}: winner moved ${before} -> ${now}`) } }
    else if (Date.parse(b.created_at) < TIES_RECORDED_SINCE) fails.push(`${b.battle_id}: older battle became ${now}`)
    if (now === 'none' && !resultPending(b) && Number(b.artist1_pool) !== Number(b.artist2_pool)) fails.push(`${b.battle_id}: finished with a bigger pool but has no winner`)
    if ((now === 'tie') !== ((b.quick_battles_overall_winner ?? '').toLowerCase() === 'tie')) fails.push(`${b.battle_id}: tie disagrees with the stored result`)
    for (const [side, link] of [['a', b.artist1_music_link], ['b', b.artist2_music_link]] as const)
      if (/audius\.co\/aporkalypse78\//i.test(link ?? '')) addResult(apork, sideResult(now, side))
  }
  console.log({ battles: rows.length, ...counts, changedWinner, aporkalypse: apork })
  console.log(fails.length ? `FAILED\n${fails.slice(0, 20).join('\n')}` : 'OK: every stored tie is a tie, no decided winner moved, nothing before 2026-07-22 changed')
  process.exit(fails.length ? 1 : 0)
}
main().catch(e => { console.error(e); process.exit(1) })
