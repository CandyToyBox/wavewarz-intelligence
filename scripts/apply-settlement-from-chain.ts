/**
 * Apply byte-249 (total_distribution_amount) from Zaal's chain re-read to
 * battles.total_distribution_amount. Chain truth: ~450 SOL across ~1,506
 * battles; the column previously summed ~44 SOL because a hydration step
 * failed on most battles.
 *
 * Only writes total_distribution_amount. Does NOT touch winner_decided /
 * winner_artist_a — those are the sanctioned-outcome fields and stay untouched
 * per the house rule.
 *
 *   npx tsx scripts/apply-settlement-from-chain.ts --csv ~/wavewarz-protocol/recon/settlement-from-chain.csv [--dry-run]
 *
 * --from-chain (added 2026-12-08; runs nightly): reads byte 249 straight from
 * each battle account for every battle whose stored value is 0 or empty, and
 * writes it where the chain holds a non-zero amount. Needed because the webhook
 * reads byte 249 when a battle ends, which is before the program computes the
 * payout, so every battle created since 2026-09-15 was stored as 0.
 *
 *   npx tsx scripts/apply-settlement-from-chain.ts --from-chain [--dry-run]
 */
import * as fs from 'fs'
import * as path from 'path'
import { createClient } from '@supabase/supabase-js'
import { parseBattleAccount } from '../src/lib/solana/parser'
import { getBattleAddress } from '../src/lib/solana/pda'
import { fetchAll } from '../src/lib/supabase/fetch-all'

function loadEnv() {
  const p = path.resolve(process.cwd(), '.env.local')
  for (const line of fs.readFileSync(p, 'utf8').split('\n')) {
    const t = line.trim(); if (!t || t.startsWith('#')) continue
    const eq = t.indexOf('='); if (eq > 0) process.env[t.slice(0, eq).trim()] = t.slice(eq + 1).trim()
  }
}
loadEnv()

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

async function fromChain(dryRun: boolean) {
  const helius = process.env.NEXT_PUBLIC_HELIUS_API_KEY
  if (!helius) { console.error('need NEXT_PUBLIC_HELIUS_API_KEY'); process.exit(1) }
  const rpcUrl = `https://mainnet.helius-rpc.com/?api-key=${helius}`

  const targets = await fetchAll<{ battle_id: number; total_distribution_amount: number | string | null }>((from, to) =>
    supabase.from('battles').select('battle_id, total_distribution_amount')
      .or('total_distribution_amount.is.null,total_distribution_amount.eq.0')
      .order('battle_id', { ascending: true }).range(from, to))
  console.log(`battles stored with no payout total: ${targets.length}`)

  const updates: { battle_id: number; dist: number }[] = []
  let noAccount = 0, zeroOnChain = 0
  for (let i = 0; i < targets.length; i += 100) {
    const chunk = targets.slice(i, i + 100)
    const res = await fetch(rpcUrl, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'getMultipleAccounts',
        params: [chunk.map(b => getBattleAddress(b.battle_id).toBase58()), { encoding: 'base64' }] }),
    })
    if (!res.ok) throw new Error(`RPC HTTP ${res.status}`)
    const json = await res.json() as { result?: { value: ({ data: [string, string] } | null)[] }; error?: { message: string } }
    if (!json.result) throw new Error(`RPC error: ${json.error?.message ?? 'no result'}`)
    json.result.value.forEach((acc, k) => {
      if (!acc) { noAccount++; return }
      const parsed = parseBattleAccount(Buffer.from(acc.data[0], 'base64'))
      if (!parsed) { noAccount++; return }
      const dist = Number(parsed.totalDistributionAmount) / 1e9
      if (dist > 0) updates.push({ battle_id: chunk[k].battle_id, dist })
      else zeroOnChain++
    })
  }
  const total = updates.reduce((s, u) => s + u.dist, 0)
  console.log(`non-zero on chain: ${updates.length} (${total.toFixed(4)} SOL); zero on chain: ${zeroOnChain}; no account: ${noAccount}`)
  if (dryRun) { console.log('DRY RUN, no writes'); return }

  let done = 0
  for (const u of updates) {
    // Only this column. The guard on the stored value means a value written
    // meanwhile by the webhook is never overwritten.
    const { error } = await supabase.from('battles')
      .update({ total_distribution_amount: u.dist })
      .eq('battle_id', u.battle_id)
      .or('total_distribution_amount.is.null,total_distribution_amount.eq.0')
    if (error) { console.warn(`  ${u.battle_id}: ${error.message}`); continue }
    done++
  }
  console.log(`updated ${done} battles`)
}

async function main() {
  const dryRun = process.argv.includes('--dry-run')
  if (process.argv.includes('--from-chain')) return fromChain(dryRun)
  const csvArg = process.argv.find(a => a.startsWith('--csv='))
    ?? (() => { const i = process.argv.indexOf('--csv'); return i >= 0 ? `--csv=${process.argv[i + 1]}` : undefined })()
  if (!csvArg) { console.error('need --csv <path>'); process.exit(1) }
  const csvPath = csvArg.replace('--csv=', '').replace(/^~/, process.env.HOME!)

  const lines = fs.readFileSync(csvPath, 'utf8').trim().split('\n').slice(1)
  const rows = lines.map(l => {
    const [battle_id, dist] = l.split(',')
    return { battle_id: Number(battle_id), dist: Number(dist) }
  }).filter(r => Number.isFinite(r.battle_id))

  console.log(`${rows.length} rows in CSV; ${rows.filter(r => r.dist > 0).length} with non-zero distribution`)
  const total = rows.reduce((s, r) => s + r.dist, 0)
  console.log(`total distribution on chain: ${total.toFixed(2)} SOL`)
  if (dryRun) { console.log('DRY RUN — no writes'); return }

  let done = 0, changed = 0
  for (const r of rows) {
    const { error } = await supabase.from('battles')
      .update({ total_distribution_amount: r.dist })
      .eq('battle_id', r.battle_id)
    if (error) { console.warn(`  ${r.battle_id}: ${error.message}`); continue }
    done++
    if (done % 200 === 0) process.stdout.write(`  ${done}/${rows.length}\r`)
  }
  console.log(`\nupdated ${done} battles`)
}
main().catch(e => { console.error(e); process.exit(1) })
