import { createClient } from '@/lib/supabase/server'
import { getArtistStats, isUUID, type ArtistStats } from '@/lib/artist-stats'

/**
 * Artist identity for the public API — one place that turns "who is this?"
 * into a profile + wallets, shared by /artists/:id and the `artist` filter on
 * /battles and /events so the three can never disagree.
 *
 * Identity sources, strongest first:
 *   artist_profiles (curated) → artist_wallets (linked wallets) →
 *   battle_artist_overrides (per-battle reassignment, e.g. sub-profiles like
 *   "AI LUI" or "Taji Kamikaze" that battle from another artist's wallet) →
 *   the Audius handle inside a Quick Battle song link (uploader, not the typed
 *   song title) → the X handle typed on the battle row.
 */

export const SOLANA_WALLET = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/
const HANDLE = /^[A-Za-z0-9_.-]{1,40}$/

export type MatchedBy = 'profileId' | 'wallet' | 'twitterHandle' | 'audiusHandle' | 'audiusSongLink' | 'displayName'

type ProfileRow = {
  artist_id: string
  display_name: string | null
  primary_wallet: string | null
  twitter_handle: string | null
  audius_handle: string | null
  profile_picture_url: string | null
}

export const normHandle = (v: string | null | undefined) => (v ?? '').trim().replace(/^@/, '').toLowerCase()
export const cleanHandle = (v: string | null | undefined) => (v ?? '').trim().replace(/^@/, '') || null

/** Audius handle from an audius.co song link (as typed, not lowercased); null for any other host. */
export function audiusHandleFromLink(link: string | null | undefined): string | null {
  if (!link) return null
  try {
    const url = new URL(link.trim())
    if (url.hostname.replace(/^www\./, '').toLowerCase() !== 'audius.co') return null
    return decodeURIComponent(url.pathname.split('/').filter(Boolean)[0] ?? '').trim() || null
  } catch {
    return null
  }
}

// ─── Profile index: wallet / override → profile ──────────────────────────────

export type ProfileInfo = {
  profileId: string
  displayName: string | null
  primaryWallet: string | null
  twitterHandle: string | null
  audiusHandle: string | null
  profilePictureUrl: string | null
}

export type SideProfile = ProfileInfo & {
  /** true when battle_artist_overrides reassigned this side to a profile that doesn't own the wallet. */
  viaOverride: boolean
}

export type ProfileIndex = {
  /** Profile for one side of one battle: override first, then wallet (primary or linked). */
  forSide(battleId: number, wallet: string | null): SideProfile | null
}

/**
 * Identity fields for one side of a battle. `name` on the battle row stays as
 * typed (on a Quick Battle it is the SONG TITLE); `artistName` is the curated
 * profile name. When an override moved the side to a sub-profile, the X
 * handle typed on the battle row belongs to the wallet owner, not the
 * sub-profile, so it is not borrowed.
 */
export function sideIdentity(profile: SideProfile | null, battleTwitter: string | null, musicLink: string | null) {
  return {
    profileId: profile?.profileId ?? null,
    artistName: profile?.displayName ?? null,
    twitterHandle: profile?.twitterHandle ?? (profile?.viaOverride ? null : cleanHandle(battleTwitter)),
    audiusHandle: audiusHandleFromLink(musicLink) ?? profile?.audiusHandle ?? null,
    profilePictureUrl: profile?.profilePictureUrl ?? null,
  }
}

export async function loadProfileIndex(battleIds?: number[]): Promise<ProfileIndex> {
  const supabase = await createClient()
  const [profilesRes, walletsRes, overridesRes] = await Promise.all([
    supabase.from('artist_profiles').select('artist_id,display_name,primary_wallet,twitter_handle,audius_handle,profile_picture_url'),
    supabase.from('artist_wallets').select('artist_id,wallet_address'),
    battleIds && battleIds.length
      ? supabase.from('battle_artist_overrides').select('battle_id,wallet,artist_id').in('battle_id', battleIds)
      : battleIds
        ? Promise.resolve({ data: [] as { battle_id: number; wallet: string; artist_id: string }[] })
        : supabase.from('battle_artist_overrides').select('battle_id,wallet,artist_id'),
  ])

  const byId = new Map<string, ProfileInfo>()
  for (const p of (profilesRes.data ?? []) as ProfileRow[]) {
    byId.set(p.artist_id, {
      profileId: p.artist_id,
      displayName: p.display_name?.trim() || null,
      primaryWallet: p.primary_wallet,
      twitterHandle: cleanHandle(p.twitter_handle),
      audiusHandle: cleanHandle(p.audius_handle),
      profilePictureUrl: p.profile_picture_url,
    })
  }
  const walletToId = new Map<string, string>()
  for (const p of byId.values()) if (p.primaryWallet) walletToId.set(p.primaryWallet, p.profileId)
  for (const w of walletsRes.data ?? []) walletToId.set(w.wallet_address, w.artist_id)
  const overrideToId = new Map<string, string>()
  for (const o of overridesRes.data ?? []) overrideToId.set(`${o.battle_id}|${o.wallet}`, o.artist_id)

  return {
    forSide(battleId, wallet) {
      if (!wallet) return null
      const overrideId = overrideToId.get(`${battleId}|${wallet}`)
      const ownerId = walletToId.get(wallet)
      const id = overrideId ?? ownerId
      const p = id ? byId.get(id) : undefined
      return p ? { ...p, viaOverride: !!overrideId && overrideId !== ownerId } : null
    },
  }
}

// ─── Resolving a user-supplied artist id ────────────────────────────────────

export type Resolution =
  | { kind: 'found'; id: string; matchedBy: MatchedBy }
  | { kind: 'ambiguous'; candidates: { id: string; name: string | null }[]; matchedBy: MatchedBy }
  | { kind: 'none' }

/**
 * `raw` may be a profile id, a wallet, an X or Audius handle on a profile
 * ("@" optional), an exact profile display name, or an Audius handle from a
 * Quick Battle song link — tried in that order. Curated profile matches win
 * over the raw song-link scan.
 */
export async function resolveArtistId(raw: string): Promise<Resolution> {
  const id = raw.trim()
  if (isUUID(id)) return { kind: 'found', id, matchedBy: 'profileId' }
  if (SOLANA_WALLET.test(id)) return { kind: 'found', id, matchedBy: 'wallet' }

  const handle = normHandle(id)
  const supabase = await createClient()
  const { data: profiles } = await supabase
    .from('artist_profiles')
    .select('artist_id,display_name,twitter_handle,audius_handle')
  const all = (profiles ?? []) as Pick<ProfileRow, 'artist_id' | 'display_name' | 'twitter_handle' | 'audius_handle'>[]

  const pick = (hits: typeof all, matchedBy: MatchedBy): Resolution | null => {
    if (hits.length === 1) return { kind: 'found', id: hits[0].artist_id, matchedBy }
    if (hits.length > 1) return { kind: 'ambiguous', matchedBy, candidates: hits.map(p => ({ id: p.artist_id, name: p.display_name })) }
    return null
  }

  if (HANDLE.test(handle)) {
    const r = pick(all.filter(p => normHandle(p.twitter_handle) === handle), 'twitterHandle')
      ?? pick(all.filter(p => normHandle(p.audius_handle) === handle), 'audiusHandle')
    if (r) return r
  }

  const byName = pick(all.filter(p => normHandle(p.display_name) === handle), 'displayName')
  if (byName) return byName

  if (HANDLE.test(handle)) {
    // Audius handle in a Quick Battle song link — the key most Quick Battle
    // artists without a profile or X handle still have. `_` is a LIKE
    // wildcard, so over-match in SQL and filter exactly here.
    const prefix = `https://audius.co/${handle}/%`
    const [a1, a2] = await Promise.all([
      supabase.from('battles').select('artist1_wallet,artist1_music_link')
        .eq('is_test_battle', false).ilike('artist1_music_link', prefix).limit(1000),
      supabase.from('battles').select('artist2_wallet,artist2_music_link')
        .eq('is_test_battle', false).ilike('artist2_music_link', prefix).limit(1000),
    ])
    const wallets = new Set<string>()
    for (const r of a1.data ?? []) if (normHandle(audiusHandleFromLink(r.artist1_music_link)) === handle && r.artist1_wallet) wallets.add(r.artist1_wallet)
    for (const r of a2.data ?? []) if (normHandle(audiusHandleFromLink(r.artist2_music_link)) === handle && r.artist2_wallet) wallets.add(r.artist2_wallet)
    if (wallets.size === 1) return { kind: 'found', id: [...wallets][0], matchedBy: 'audiusSongLink' }
    if (wallets.size > 1) {
      // Several wallets are fine when they all belong to one linked profile.
      const list = [...wallets]
      const first = await getArtistStats(list[0])
      if (first && list.every(w => first.allWallets.includes(w))) {
        return { kind: 'found', id: list[0], matchedBy: 'audiusSongLink' }
      }
      return { kind: 'ambiguous', matchedBy: 'audiusSongLink', candidates: list.map(w => ({ id: w, name: null })) }
    }
  }

  return { kind: 'none' }
}

export type ArtistScope =
  | { ok: true; stats: ArtistStats; matchedBy: MatchedBy }
  | { ok: false; status: 404 | 409; body: Record<string, unknown> }

/** Resolve `raw` all the way to the artist's computed record (same as the artist page). */
export async function resolveArtistScope(raw: string): Promise<ArtistScope> {
  const resolution = await resolveArtistId(raw)
  if (resolution.kind === 'none') return { ok: false, status: 404, body: { error: 'Artist not found' } }
  if (resolution.kind === 'ambiguous') {
    return {
      ok: false,
      status: 409,
      body: {
        error: 'More than one artist matches. Look up one of the candidates by id.',
        matchedBy: resolution.matchedBy,
        candidates: resolution.candidates.map(c => ({ ...c, url: `https://wavewarz.info/api/public/artists/${c.id}` })),
      },
    }
  }
  const stats = await getArtistStats(resolution.id)
  if (!stats) return { ok: false, status: 404, body: { error: 'Artist not found' } }
  return { ok: true, stats, matchedBy: resolution.matchedBy }
}

// ─── Shared query params ────────────────────────────────────────────────────

export type TimeWindow = { from: string | null; to: string | null }

/**
 * `year=2026` or `from` / `to` (ISO dates, `to` exclusive). Returns an error
 * string for bad input rather than silently ignoring it.
 */
export function parseTimeWindow(sp: URLSearchParams): TimeWindow | { error: string } {
  const year = sp.get('year')
  let from: string | null = null
  let to: string | null = null
  if (year) {
    if (!/^\d{4}$/.test(year)) return { error: 'year must be a 4-digit year, e.g. year=2026' }
    from = `${year}-01-01T00:00:00Z`
    to = `${Number(year) + 1}-01-01T00:00:00Z`
  }
  for (const key of ['from', 'to'] as const) {
    const v = sp.get(key)
    if (!v) continue
    const t = Date.parse(v)
    if (Number.isNaN(t)) return { error: `${key} must be an ISO date, e.g. ${key}=2026-01-01` }
    const iso = new Date(t).toISOString()
    if (key === 'from') from = from && from > iso ? from : iso
    else to = to && to < iso ? to : iso
  }
  return { from, to }
}

export function inWindow(createdAt: string, w: TimeWindow): boolean {
  const t = Date.parse(createdAt)
  return (!w.from || t >= Date.parse(w.from)) && (!w.to || t < Date.parse(w.to))
}

/** Query params this endpoint doesn't know — reported back instead of silently ignored. */
export function unknownParams(sp: URLSearchParams, allowed: string[]): string[] {
  return [...new Set([...sp.keys()].filter(k => !allowed.includes(k)))]
}
