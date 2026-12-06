'use server'

import { createAdminClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { cookies } from 'next/headers'
import { ADMIN_COOKIE, verifyAdminSessionToken } from '@/lib/admin-session'
import { scheduleClipToPostiz, isPostizConfigured } from '@/lib/postiz'
import type { Platform, PlatformCaptions } from '@/lib/postiz'

// Server Actions are callable directly (bypassing the admin layout's redirect
// check) once their action ID is known — the layout gate alone does not
// protect them. Every exported action below must call this first.
async function requireAdmin(): Promise<void> {
  const cookieStore = await cookies()
  if (!(await verifyAdminSessionToken(cookieStore.get(ADMIN_COOKIE)?.value))) {
    throw new Error('Unauthorized')
  }
}

// ─── Judging ──────────────────────────────────────────────────────────────────

type JudgingPayload = {
  battleId: number
  humanJudge: 'a' | 'b'
  xPoll: 'a' | 'b'
  solVote: 'a' | 'b'
  winner: 'a' | 'b'
}

export async function submitJudging(payload: JudgingPayload): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin()
  const supabase = await createAdminClient()
  const { error } = await supabase
    .from('battles')
    .update({
      winner_artist_a: payload.winner === 'a' ? 1 : 0,
      winner_decided: true,
      main_event_human_judge: payload.humanJudge === 'a' ? 'artist_a' : 'artist_b',
      main_event_x_poll_winner: payload.xPoll === 'a' ? 'artist_a' : 'artist_b',
      main_event_sol_vote_winner: payload.solVote === 'a' ? 'artist_a' : 'artist_b',
      main_event_judged_at: new Date().toISOString(),
      // Entered by hand now, so none of the factors are rebuilt any more
      // (migrations/010_main_event_factor_sources.sql).
      main_event_factor_sources: null,
    })
    .eq('battle_id', payload.battleId)
  if (error) return { ok: false, error: error.message }
  revalidatePath('/admin')
  revalidatePath(`/battles/${payload.battleId}`)
  revalidatePath('/battles')
  return { ok: true }
}

// ─── Calendar Flyer Upload ────────────────────────────────────────────────────

export async function uploadCalendarFlyer(formData: FormData): Promise<{ url?: string; error?: string }> {
  try {
    await requireAdmin()
    const file = formData.get('file') as File | null
    if (!file || !file.size) return { error: 'No file provided' }

    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
      return { error: 'Storage not configured — SUPABASE_SERVICE_ROLE_KEY is missing from environment variables' }
    }

    const supabase = createAdminClient()

    // Ensure bucket exists — ignore "already exists" error
    await supabase.storage.createBucket('flyers', { public: true, fileSizeLimit: 5 * 1024 * 1024 })

    const ext = file.name.split('.').pop()?.toLowerCase() ?? 'jpg'
    const filename = `calendar/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`

    const bytes = await file.arrayBuffer()
    const { data, error } = await supabase.storage
      .from('flyers')
      .upload(filename, bytes, { contentType: file.type, upsert: false })

    if (error) return { error: `Storage upload failed: ${error.message}` }

    const { data: { publicUrl } } = supabase.storage.from('flyers').getPublicUrl(data.path)
    return { url: publicUrl }
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Unexpected upload error' }
  }
}

// ─── Battle Media ─────────────────────────────────────────────────────────────

export async function updateBattleMedia(payload: {
  battleId: number
  youtubeReplayLink: string | null
  streamLink: string | null
  imageUrl: string | null
}): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin()
  const supabase = await createAdminClient()
  const { error } = await supabase
    .from('battles')
    .update({
      youtube_replay_link: payload.youtubeReplayLink || null,
      stream_link: payload.streamLink || null,
      image_url: payload.imageUrl || null,
    })
    .eq('battle_id', payload.battleId)
  if (error) return { ok: false, error: error.message }
  revalidatePath('/admin')
  revalidatePath(`/battles/${payload.battleId}`)
  return { ok: true }
}

// ─── Artist Profiles ──────────────────────────────────────────────────────────

export async function upsertArtistProfile(payload: {
  artistId: string | null
  displayName: string
  primaryWallet: string | null
  audiusHandle: string | null
  twitterHandle: string | null
  pfpUrl: string | null
  bio: string | null
  youtubeUrl: string | null
  instagramHandle: string | null
  tiktokHandle: string | null
}): Promise<{ ok: boolean; artistId?: string; error?: string }> {
  await requireAdmin()
  const supabase = await createAdminClient()

  const socialLinks = {
    ...(payload.youtubeUrl ? { youtube: payload.youtubeUrl } : {}),
    ...(payload.instagramHandle ? { instagram: payload.instagramHandle } : {}),
    ...(payload.tiktokHandle ? { tiktok: payload.tiktokHandle } : {}),
  }

  if (payload.artistId) {
    const { error } = await supabase
      .from('artist_profiles')
      .update({
        display_name: payload.displayName,
        primary_wallet: payload.primaryWallet || null,
        audius_handle: payload.audiusHandle || null,
        twitter_handle: payload.twitterHandle || null,
        profile_picture_url: payload.pfpUrl || null,
        bio: payload.bio || null,
        social_links: Object.keys(socialLinks).length > 0 ? socialLinks : null,
      })
      .eq('artist_id', payload.artistId)
    if (error) return { ok: false, error: error.message }
    revalidatePath('/admin')
    if (payload.primaryWallet) revalidatePath(`/artist/${payload.primaryWallet}`)
    return { ok: true, artistId: payload.artistId }
  } else {
    const { data, error } = await supabase
      .from('artist_profiles')
      .insert({
        display_name: payload.displayName,
        primary_wallet: payload.primaryWallet || null,
        audius_handle: payload.audiusHandle || null,
        twitter_handle: payload.twitterHandle || null,
        profile_picture_url: payload.pfpUrl || null,
        bio: payload.bio || null,
        social_links: Object.keys(socialLinks).length > 0 ? socialLinks : null,
      })
      .select('artist_id')
      .single()
    if (error) return { ok: false, error: error.message }
    revalidatePath('/admin')
    return { ok: true, artistId: data.artist_id }
  }
}

export async function linkWalletToArtist(payload: {
  artistId: string
  walletAddress: string
}): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin()
  const supabase = await createAdminClient()
  const { error } = await supabase
    .from('artist_wallets')
    .upsert({ wallet_address: payload.walletAddress, artist_id: payload.artistId })
  if (error) return { ok: false, error: error.message }
  revalidatePath('/admin')
  return { ok: true }
}

export async function unlinkWallet(walletAddress: string): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin()
  const supabase = await createAdminClient()
  const { error } = await supabase
    .from('artist_wallets')
    .delete()
    .eq('wallet_address', walletAddress)
  if (error) return { ok: false, error: error.message }
  revalidatePath('/admin')
  return { ok: true }
}

export async function deleteArtistProfile(artistId: string): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin()
  const supabase = await createAdminClient()
  const { error } = await supabase
    .from('artist_profiles')
    .delete()
    .eq('artist_id', artistId)
  if (error) return { ok: false, error: error.message }
  revalidatePath('/admin')
  return { ok: true }
}

// ─── Battle Artist Overrides (splits one wallet across multiple profiles) ─────
// Lets a specific battle resolve to a different artist_profile than the wallet's
// default — e.g. an "AI LUI" sub-profile for the same wallet as the real Lui.
// Applies to Main Event battles; Quick Battles are keyed by song, not artist,
// so this doesn't need to touch those.

export async function setBattleArtistOverride(payload: {
  battleId: number
  wallet: string
  artistId: string
}): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin()
  const supabase = await createAdminClient()
  const { error } = await supabase
    .from('battle_artist_overrides')
    .upsert({ battle_id: payload.battleId, wallet: payload.wallet, artist_id: payload.artistId })
  if (error) return { ok: false, error: error.message }
  revalidatePath('/admin')
  revalidatePath('/leaderboards/artists')
  revalidatePath(`/battles/${payload.battleId}`)
  return { ok: true }
}

export async function removeBattleArtistOverride(payload: {
  battleId: number
  wallet: string
}): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin()
  const supabase = await createAdminClient()
  const { error } = await supabase
    .from('battle_artist_overrides')
    .delete()
    .eq('battle_id', payload.battleId)
    .eq('wallet', payload.wallet)
  if (error) return { ok: false, error: error.message }
  revalidatePath('/admin')
  revalidatePath('/leaderboards/artists')
  revalidatePath(`/battles/${payload.battleId}`)
  return { ok: true }
}

// Find every Main Event battle a wallet appears in, and any current override
// for each — used to build the "which profile does each of this wallet's
// main-event battles belong to" admin tool.
export async function getMainEventBattlesForWallet(wallet: string): Promise<{
  battles: {
    battle_id: number
    artist1_name: string | null
    artist2_name: string | null
    artist1_wallet: string | null
    artist2_wallet: string | null
    created_at: string
    overrideArtistId: string | null
  }[]
  error?: string
}> {
  await requireAdmin()
  const supabase = await createAdminClient()
  const { data: battles, error } = await supabase
    .from('battles')
    .select('battle_id, artist1_name, artist2_name, artist1_wallet, artist2_wallet, created_at')
    .eq('is_main_battle', true)
    .eq('is_test_battle', false)
    .or(`artist1_wallet.eq.${wallet},artist2_wallet.eq.${wallet}`)
    .order('created_at', { ascending: false })
  if (error) return { battles: [], error: error.message }

  const { data: overrides } = await supabase
    .from('battle_artist_overrides')
    .select('battle_id, artist_id')
    .eq('wallet', wallet)
  const overrideMap = new Map((overrides ?? []).map(o => [o.battle_id, o.artist_id]))

  return {
    battles: (battles ?? []).map(b => ({ ...b, overrideArtistId: overrideMap.get(b.battle_id) ?? null })),
  }
}

// ─── Calendar Events ──────────────────────────────────────────────────────────

type CalendarEventRow = {
  id: string
  title: string
  description: string | null
  event_date: string
  event_time: string | null
  event_type: string
  location_or_link: string | null
  flyer_url: string | null
  is_featured: boolean
  is_active: boolean
}

function formDataToCalendarEvent(fd: FormData) {
  return {
    title: String(fd.get('title') ?? '').trim(),
    description: String(fd.get('description') ?? '').trim() || null,
    event_date: String(fd.get('event_date') ?? ''),
    event_time: String(fd.get('event_time') ?? '').trim() || null,
    event_type: String(fd.get('event_type') ?? 'BATTLE'),
    location_or_link: String(fd.get('location_or_link') ?? '').trim() || null,
    flyer_url: String(fd.get('flyer_url') ?? '').trim() || null,
    is_featured: fd.get('is_featured') === 'on',
    is_active: fd.get('is_active') === 'on',
  }
}

export async function addCalendarEvent(fd: FormData): Promise<{ event?: CalendarEventRow; error?: string }> {
  await requireAdmin()
  const supabase = await createAdminClient()
  const payload = formDataToCalendarEvent(fd)
  if (!payload.title || !payload.event_date) return { error: 'Title and date are required.' }
  const { data, error } = await supabase
    .from('calendar_events')
    .insert(payload)
    .select()
    .single()
  if (error) return { error: error.message }
  revalidatePath('/')
  revalidatePath('/admin')
  return { event: data as CalendarEventRow }
}

export async function updateCalendarEvent(id: string, fd: FormData): Promise<{ event?: CalendarEventRow; error?: string }> {
  await requireAdmin()
  const supabase = await createAdminClient()
  const payload = formDataToCalendarEvent(fd)
  if (!payload.title || !payload.event_date) return { error: 'Title and date are required.' }
  const { data, error } = await supabase
    .from('calendar_events')
    .update({ ...payload, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single()
  if (error) return { error: error.message }
  revalidatePath('/')
  revalidatePath('/admin')
  return { event: data as CalendarEventRow }
}

export async function deleteCalendarEvent(id: string): Promise<{ error?: string }> {
  await requireAdmin()
  const supabase = await createAdminClient()
  const { error } = await supabase
    .from('calendar_events')
    .delete()
    .eq('id', id)
  if (error) return { error: error.message }
  revalidatePath('/')
  revalidatePath('/admin')
  return {}
}

// ─── Clip Management ──────────────────────────────────────────────────────────

export async function approveClip(payload: {
  clipId: number
  platforms: string[]
  scheduledAt: string
  captions?: Record<string, string>
}): Promise<{ ok: boolean; postizId?: string; postizError?: string; error?: string }> {
  await requireAdmin()
  const supabase = await createAdminClient()

  // Fetch the full clip to get telegram_file_id and existing AI captions as fallback
  const { data: clip } = await supabase
    .from('clips')
    .select('telegram_file_id,caption,captions')
    .eq('id', payload.clipId)
    .single()

  // Merge captions: UI input → DB AI captions → original caption fallback
  const dbCaptions = (clip?.captions ?? {}) as Record<string, string>
  const fallback   = clip?.caption ?? ''
  const merged: PlatformCaptions = {
    youtube:   payload.captions?.youtube   || dbCaptions.youtube   || fallback,
    twitter:   payload.captions?.twitter   || dbCaptions.twitter   || fallback,
    instagram: payload.captions?.instagram || dbCaptions.instagram || fallback,
    tiktok:    payload.captions?.tiktok    || dbCaptions.tiktok    || fallback,
  }

  const updates: Record<string, unknown> = {
    status:           'approved',
    pending_platforms: payload.platforms,
    scheduled_at:     payload.scheduledAt,
    captions:         merged,
  }

  const { error } = await supabase.from('clips').update(updates).eq('id', payload.clipId)
  if (error) return { ok: false, error: error.message }

  // ── Direct Postiz trigger (soft-fail — approval still works without it) ──
  let postizId: string | undefined
  let postizError: string | undefined

  if (isPostizConfigured() && clip?.telegram_file_id) {
    const result = await scheduleClipToPostiz({
      telegramFileId: clip.telegram_file_id as string,
      captions:       merged,
      platforms:      payload.platforms as Platform[],
      scheduledAt:    new Date(payload.scheduledAt),
    })

    if (result.postizId) {
      postizId = result.postizId
      await supabase
        .from('clips')
        .update({ postiz_post_id: postizId })
        .eq('id', payload.clipId)
    } else {
      postizError = result.error
      console.warn('[approveClip] Postiz trigger failed:', result.error)
    }
  }

  revalidatePath('/admin')
  return { ok: true, postizId, postizError }
}

export async function rejectClip(clipId: number): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin()
  const supabase = await createAdminClient()
  const { error } = await supabase.from('clips').update({ status: 'rejected' }).eq('id', clipId)
  if (error) return { ok: false, error: error.message }
  revalidatePath('/admin')
  return { ok: true }
}

export async function saveClipEdits(payload: {
  clipId: number
  captions?: Record<string, string>
  platforms?: string[]
  scheduledAt?: string
}): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin()
  const supabase = await createAdminClient()
  const updates: Record<string, unknown> = {}
  if (payload.captions && Object.keys(payload.captions).length > 0) updates.captions = payload.captions
  if (payload.platforms) updates.pending_platforms = payload.platforms
  if (payload.scheduledAt) updates.scheduled_at = payload.scheduledAt
  if (Object.keys(updates).length === 0) return { ok: true }
  const { error } = await supabase.from('clips').update(updates).eq('id', payload.clipId)
  if (error) return { ok: false, error: error.message }
  revalidatePath('/admin')
  return { ok: true }
}

// ─── Platform Stats ───────────────────────────────────────────────────────────

type PlatformStatsRow = {
  spotify_monthly_streams: number
  spotify_total_streams: number
  spotify_profile_url: string | null
}

export async function updatePlatformStats(fd: FormData): Promise<{ stats?: PlatformStatsRow; error?: string }> {
  await requireAdmin()
  const supabase = await createAdminClient()
  const payload = {
    spotify_monthly_streams: parseInt(String(fd.get('spotify_monthly_streams') ?? '0')) || 0,
    spotify_total_streams: parseInt(String(fd.get('spotify_total_streams') ?? '0')) || 0,
    spotify_profile_url: String(fd.get('spotify_profile_url') ?? '').trim() || null,
    updated_at: new Date().toISOString(),
  }
  const { data, error } = await supabase
    .from('platform_stats')
    .update(payload)
    .eq('id', 1)
    .select('spotify_monthly_streams, spotify_total_streams, spotify_profile_url')
    .single()
  if (error) return { error: error.message }
  revalidatePath('/')
  revalidatePath('/admin')
  return { stats: data as PlatformStatsRow }
}
