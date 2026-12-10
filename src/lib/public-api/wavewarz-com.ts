/**
 * Read-only reads from wavewarz.com's own public routes, for the two endpoints that
 * serve things this database does not hold: the pending Quick Battle queue and the
 * live poll. Nothing here writes. Only an allow-list of fields is passed on:
 * wallets, signatures, payment amounts and user ids never leave this file.
 */
const BASE = (process.env.WAVEWARZ_COM_URL || 'https://www.wavewarz.com').replace(/\/$/, '')

export async function fetchWavewarzCom(path: string): Promise<{ ok: boolean; status: number; json: unknown }> {
  const res = await fetch(BASE + path, { headers: { accept: 'application/json' }, cache: 'no-store', signal: AbortSignal.timeout(4000) })
  let json: unknown = null
  try { json = await res.json() } catch { /* leave null */ }
  return { ok: res.ok, status: res.status, json }
}

export const publicCors = (maxAge: number) => ({
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Cache-Control': `public, s-maxage=${maxAge}, stale-while-revalidate=${maxAge * 2}`,
})

/**
 * Per-visitor limit for the routes that read wavewarz.com for you.
 * Best effort: the count lives in each server instance's memory, so it caps one visitor on one
 * instance. Cached answers never reach this code. Returns a 429 response, or null to carry on.
 */
const hits = new Map<string, { n: number; reset: number }>()
export function visitorLimit(req: Request, max = 60, windowMs = 60_000): Response | null {
  const now = Date.now()
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'
  if (hits.size > 5000) for (const [k, v] of hits) if (v.reset < now) hits.delete(k)
  const h = hits.get(ip)
  if (!h || h.reset < now) { hits.set(ip, { n: 1, reset: now + windowMs }); return null }
  if (++h.n <= max) return null
  const wait = Math.max(1, Math.ceil((h.reset - now) / 1000))
  return new Response(JSON.stringify({ error: 'rate_limited', retryAfterSeconds: wait }), {
    status: 429,
    headers: { ...publicCors(0), 'Cache-Control': 'no-store', 'Content-Type': 'application/json', 'Retry-After': String(wait) },
  })
}

type Raw = Record<string, unknown>
const str = (v: unknown) => (typeof v === 'string' && v ? v : null)
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null)
const LAMPORTS = 1_000_000_000

export type QueueSong = { handle: string | null; title: string | null; artworkUrl: string | null; audiusTrackId: string | null; audiusUrl: string | null; durationSeconds: number | null }
export type QueueEntry = { position: number | null; id: string; status: string; battleId: string | null; queuedAt: string | null; launchedAt: string | null; songA: QueueSong; songB: QueueSong }

function song(e: Raw, n: 1 | 2): QueueSong {
  return {
    handle: str(e[`artist${n}_handle`]),
    title: str(e[`artist${n}_track_title`]),
    artworkUrl: str(e[`artist${n}_artwork_url`]),
    audiusTrackId: str(e[`artist${n}_audius_track_id`]),
    audiusUrl: str(e[`artist${n}_stream_url`]),
    durationSeconds: num(e[`artist${n}_duration_seconds`]),
  }
}

function entry(e: Raw, position: number | null): QueueEntry {
  const bid = e.battle_id
  return {
    position, id: String(e.id ?? ''), status: str(e.status) ?? 'queued',
    battleId: bid == null ? null : String(bid),
    queuedAt: str(e.queued_at), launchedAt: str(e.launched_at),
    songA: song(e, 1), songB: song(e, 2),
  }
}

export function shapeQueue(raw: unknown) {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Raw
  const active = (Array.isArray(r.active) ? r.active : []).map((e, i) => entry(e as Raw, i === 0 ? 0 : null))
  const queued = (Array.isArray(r.queued) ? r.queued : []).map((e, i) => entry(e as Raw, i + 1))
  const s = (r.skipState && typeof r.skipState === 'object' ? r.skipState : {}) as Raw
  const minSkip = num(s.min_skip_lamports), topBid = num(s.top_bid_lamports)
  return {
    active, queued, queuedCount: queued.length,
    skip: {
      minSkipSol: minSkip == null ? null : minSkip / LAMPORTS,
      topBidSol: topBid == null ? null : topBid / LAMPORTS,
      status: str(s.priority_status),
    },
  }
}

export function shapePoll(raw: unknown) {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Raw
  const t = (r.totals && typeof r.totals === 'object' ? r.totals : {}) as Raw
  const f = (r.finalized && typeof r.finalized === 'object' ? r.finalized : null) as Raw | null
  const side = (v: unknown) => (v === 'A' || v === 'B' ? v : null)
  return {
    battleId: String(r.battleId ?? ''),
    votes: { a: num(t.A) ?? 0, b: num(t.B) ?? 0, total: num(t.total) ?? 0 },
    locked: r.locked === true,
    winner: side(r.winner),
    finalized: f ? { winner: side(f.poll_winner), votesA: num(f.poll_votes_a), votesB: num(f.poll_votes_b), at: str(f.poll_finalized_at) } : null,
  }
}
