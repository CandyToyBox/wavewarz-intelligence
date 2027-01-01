import { createClient } from '@/lib/supabase/server'
import { chartsFactor, quickOutcome, resultPending, undecidedSettlement, wonWithoutPick } from '@/lib/quick-battle-outcome'
import { stableArtUrl } from '@/lib/artwork'
import { canonicalSongKey } from '@/lib/song-identity'
import { getLiveSolPrice, solToUsd } from '@/lib/coingecko'
import { formatSol, calculateArtistEarnings, calculatePlatformRevenue, calculateSettlementBreakdown, getWinnerLoserPools } from '@/lib/wavewarz-math'
import { resolveAudiusTrack } from '@/lib/audius'
import { getBattleAddress, getBattleVaultAddress, getArtistAMintAddress, getArtistBMintAddress, PROGRAM_ID } from '@/lib/solana/pda'
import { Badge } from '@/components/ui/badge'
import { ShareStatz } from '@/components/share-statz'
import { shareOgImages } from '@/lib/share-options'
import { Tip } from '@/components/tip'
import { SolscanLink } from '@/components/solscan-link'
import { ArtistAvatarImg } from '@/components/artist-avatar-img'
import { BattleStage } from '@/components/battle-stage/battle-stage'
import { isBattleLive } from '@/lib/battle-metrics'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'

type Props = { params: Promise<{ id: string }>; searchParams?: Promise<Record<string, string | string[] | undefined>> }

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { id } = await params
  const { card } = (await searchParams) ?? {}
  const images = shareOgImages('battle', id, card)
  return {
    title: `Battle #${id}`,
    description: `Detailed stats for WaveWarZ battle #${id}.`,
    openGraph: { images },
    twitter: { card: 'summary_large_image', images: images.map(i => i.url) },
  }
}

async function getBattle(id: number) {
  const supabase = await createClient()
  const { data } = await supabase
    .from('battles')
    .select('*')
    .eq('battle_id', id)
    .single()
  return data
}

type ArtistProfile = {
  primary_wallet: string
  artist_id: string | null
  profile_picture_url: string | null
  bio: string | null
  twitter_handle: string | null
  audius_handle: string | null
  display_name: string | null
}

async function getProfilesForWallets(wallets: (string | null)[]): Promise<Map<string, ArtistProfile>> {
  const valid = wallets.filter(Boolean) as string[]
  if (!valid.length) return new Map()
  const supabase = await createClient()
  const { data } = await supabase
    .from('artist_profiles')
    .select('primary_wallet,artist_id,profile_picture_url,bio,twitter_handle,audius_handle,display_name')
    .in('primary_wallet', valid)
  const map = new Map<string, ArtistProfile>()
  for (const p of data ?? []) {
    if (p.primary_wallet) map.set(p.primary_wallet, p as ArtistProfile)
  }
  return map
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'long', day: 'numeric', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
}

function fmtDuration(secs: number): string {
  const m = Math.floor(secs / 60)
  const s = secs % 60
  return `${m}m ${s}s`
}

export default async function BattleDetailPage({ params }: Props) {
  const { id } = await params
  const battleId = parseInt(id, 10)
  if (isNaN(battleId)) notFound()

  const [battle, solPrice] = await Promise.all([
    getBattle(battleId),
    getLiveSolPrice(),
  ])

  if (!battle) notFound()

  const profileMap = await getProfilesForWallets([battle.artist1_wallet, battle.artist2_wallet])
  const profile1 = profileMap.get(battle.artist1_wallet ?? '') ?? null
  const profile2 = profileMap.get(battle.artist2_wallet ?? '') ?? null

  const isQuick = battle.is_quick_battle === true
  const isCommunity = battle.is_community_battle === true

  const p1 = battle.artist1_pool ?? 0
  const p2 = battle.artist2_pool ?? 0
  const vol1 = battle.total_volume_a ?? 0
  const vol2 = battle.total_volume_b ?? 0
  const totalVol = vol1 + vol2

  // Treat as settled if winner_decided is set OR status indicates the battle is over
  const endedStatuses = ['ended', 'completed', 'settled']
  // A Quick Battle won without a DJ Wavy pick is over too, though its stored status stays Active.
  const noPickWin = isQuick && wonWithoutPick(battle)
  const isSettled = battle.winner_decided === true || noPickWin ||
    endedStatuses.includes((battle.status ?? '').toLowerCase())

  // Determine winner: use winner_artist_a if set, otherwise fall back to larger pool.
  // winner_artist_a is stored as numeric 1 (A wins) or 0 (B wins).
  // A Quick Battle that tied or never got a result has no winner. Its settlement
  // still paid out on Charts, so for those a1Won only says which side the payout
  // treated as the winner; no winner badge is shown.
  const outcome = isQuick ? quickOutcome(battle) : null
  const undecided = outcome === 'tie' || outcome === 'none'
  const paid = undecidedSettlement(battle)
  const a1Won: boolean = undecided ? paid.paidA
    : battle.winner_decided === true
    ? (Number(battle.winner_artist_a) === 1)
    : outcome ? outcome === 'a'
    : p1 >= p2  // pool-based fallback for ended battles missing the flag

  // Winner/loser crown styling should only show when a winner is actually
  // decided — isSettled alone is also true for quick battles that ended
  // without one (see isSplitTie below), where a1Won is just a pool-based
  // display fallback, not a real result.
  const hasRealWinner = noPickWin || (battle.winner_decided === true && !undecided)
  const winnerDecided = hasRealWinner

  // Quick battles that ended without a 2-of-3 majority among poll/charts/DJ
  // Wavy — flagged distinctly rather than shown as SETTLED (which would imply
  // a real result) or silently left pending. Covers both tie shapes: a factor
  // missing entirely (e.g. no DJ Wavy verdict) and a factor recorded as an
  // explicit TIE, as long as at least one of poll/DJ Wavy has real data (pure
  // "no data beyond charts" is not treated as a disagreement).
  const parseQuickBattleFactor = (raw: string | null | undefined, artist1Name: string): boolean | null => {
    if (!raw) return null
    const upper = raw.trim().toUpperCase()
    if (upper === 'TIE') return null
    if (upper === 'A' || upper === 'ARTIST_A') return true
    if (upper === 'B' || upper === 'ARTIST_B') return false
    if (raw.trim().toLowerCase() === artist1Name.trim().toLowerCase()) return true
    return null
  }
  const isSplitTie = isQuick
    && !undecided
    && !hasRealWinner
    && endedStatuses.includes((battle.status ?? '').toLowerCase())
    && (() => {
      const chartsA = p1 >= p2
      const pollA = parseQuickBattleFactor(battle.poll_winner, battle.artist1_name ?? '')
      const djA = parseQuickBattleFactor(battle.dj_wavy_winner, battle.artist1_name ?? '')
      if (pollA === null && djA === null) return false
      const votesA = (chartsA ? 1 : 0) + (pollA === true ? 1 : 0) + (djA === true ? 1 : 0)
      const votesB = (chartsA ? 0 : 1) + (pollA === false ? 1 : 0) + (djA === false ? 1 : 0)
      return votesA < 2 && votesB < 2
    })()

  const { winnerPool, loserPool } = undecided
    ? { winnerPool: Math.max(p1, p2), loserPool: paid.loserPool }
    : getWinnerLoserPools(p1, p2, a1Won)
  const noWinnerLabel = outcome === 'tie' ? 'TIE' : outcome === 'none' ? (resultPending({ created_at: battle.created_at, battle_duration: battle.battle_duration ?? null }) ? 'RESULT PENDING' : 'NO RESULT') : null

  // Display only: show stored factor codes ("A", "artist_a", "TIE") as the side's name. Never changes the result.
  const factorLabel = (raw: string | null | undefined) => {
    const v = (raw ?? '').trim(), up = v.toUpperCase()
    if (up === 'A' || up === 'ARTIST_A') return battle.artist1_name ?? 'Side A'
    if (up === 'B' || up === 'ARTIST_B') return battle.artist2_name ?? 'Side B'
    if (up === 'TIE') return 'Tie'
    return v
  }

  const a1Earn = totalVol > 0
    ? calculateArtistEarnings(vol1, loserPool, a1Won)
    : null
  const a2Earn = totalVol > 0
    ? calculateArtistEarnings(vol2, loserPool, !a1Won)
    : null

  const platform = totalVol > 0
    ? calculatePlatformRevenue(totalVol, loserPool)
    : null

  const settlement = loserPool > 0 ? calculateSettlementBreakdown(loserPool) : null

  const battleLive = !isSettled && isBattleLive({ created_at: battle.created_at, battle_duration: battle.battle_duration ?? null })

  const durationSecs = battle.end_time && battle.start_time
    ? battle.end_time - battle.start_time
    : null

  // Deterministic PDAs — same seeds as the onchain program, computed client-side
  // (no RPC call needed). Every battle has these regardless of settlement state.
  const battlePDA = getBattleAddress(battleId).toBase58()
  const vaultPDA = getBattleVaultAddress(battleId).toBase58()
  const artistAMint = getArtistAMintAddress(battleId).toBase58()
  const artistBMint = getArtistBMintAddress(battleId).toBase58()

  // Resolve Audius artwork for quick battles
  let art1: string | null = null
  let art2: string | null = null
  let genre1: string | null = null
  let genre2: string | null = null
  if (isQuick) {
    // Saved covers first (same table as the Song Charts); ask Audius only for a song not saved yet.
    const key1 = battle.artist1_music_link ? canonicalSongKey(battle.artist1_music_link, battle.artist1_name) : null
    const key2 = battle.artist2_music_link ? canonicalSongKey(battle.artist2_music_link, battle.artist2_name) : null
    const supabase = await createClient()
    const { data: saved } = await supabase.from('song_registry').select('permalink_key,artwork_url,genre')
      .in('permalink_key', [key1, key2].filter((k): k is string => !!k))
    const s1 = saved?.find(r => r.permalink_key === key1), s2 = saved?.find(r => r.permalink_key === key2)
    const [t1, t2] = await Promise.all([
      !s1?.artwork_url && battle.artist1_music_link ? resolveAudiusTrack(battle.artist1_music_link) : null,
      !s2?.artwork_url && battle.artist2_music_link ? resolveAudiusTrack(battle.artist2_music_link) : null,
    ])
    art1 = stableArtUrl(s1?.artwork_url ?? t1?.artwork?.['480x480'])
    art2 = stableArtUrl(s2?.artwork_url ?? t2?.artwork?.['480x480'])
    genre1 = s1?.genre ?? t1?.genre ?? null
    genre2 = s2?.genre ?? t2?.genre ?? null
  }

  const typeLabel = isQuick ? 'Quick Battle' : isCommunity ? 'Community Battle' : 'Main Event'
  const typeColor = isQuick ? '#7ec1fb' : isCommunity ? '#f2a74b' : '#95fe7c'

  // Same avatar precedence SidePanel uses below (quick-battle song art > stored
  // profile picture > Twitter avatar via unavatar), resolved here too since the
  // live arena needs plain URL strings, not the SidePanel JSX.
  const twitterHandle1 = battle.artist1_twitter ?? profile1?.twitter_handle ?? null
  const twitterHandle2 = battle.artist2_twitter ?? profile2?.twitter_handle ?? null
  const avatar1 = art1 ?? profile1?.profile_picture_url ?? (twitterHandle1 ? `https://unavatar.io/twitter/${twitterHandle1}` : null)
  const avatar2 = art2 ?? profile2?.profile_picture_url ?? (twitterHandle2 ? `https://unavatar.io/twitter/${twitterHandle2}` : null)

  return (
    <div className="space-y-8 max-w-4xl mx-auto">

      {/* Back */}
      <Link href="/battles" className="text-xs text-muted-foreground hover:text-white transition-colors inline-block">
        ← Back to Battles Feed
      </Link>

      {/* Header */}
      <div className="flex flex-wrap items-start gap-4 justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <Badge style={{ backgroundColor: `${typeColor}20`, color: typeColor, borderColor: `${typeColor}40` }} className="border text-[11px] font-bold tracking-widest">
              {typeLabel.toUpperCase()}
            </Badge>
            {noWinnerLabel && !(outcome === 'none' && battleLive) ? (
              <Badge className="bg-[#f2a74b]/20 text-[#f2a74b] border border-[#f2a74b]/30 text-[11px] font-bold tracking-widest">{noWinnerLabel}</Badge>
            ) : isSplitTie ? (
              <Badge className="bg-[#f2a74b]/20 text-[#f2a74b] border border-[#f2a74b]/30 text-[11px] font-bold tracking-widest">SPLIT — TIE</Badge>
            ) : isSettled ? (
              <Badge className="bg-[#95fe7c]/20 text-[#95fe7c] border border-[#95fe7c]/40 text-[11px] font-bold tracking-widest">SETTLED</Badge>
            ) : (
              <Badge className="bg-[#f2a74b]/20 text-[#f2a74b] border border-[#f2a74b]/30 text-[11px] font-bold tracking-widest animate-pulse">LIVE</Badge>
            )}
          </div>
          <h1 className="text-3xl sm:text-4xl font-display font-bold text-white tracking-tight">
            Battle <span style={{ color: typeColor }}>#{battleId}</span>
          </h1>
          {battle.created_at && (
            <p className="text-xs text-muted-foreground mt-1">{fmtDate(battle.created_at)}</p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {durationSecs !== null && (
            <div className="text-right">
              <p className="text-[11px] text-muted-foreground uppercase tracking-widest">Duration</p>
              <p className="font-mono text-sm text-white">{fmtDuration(durationSecs)}</p>
            </div>
          )}
          {battle.stream_link && (
            <a href={battle.stream_link} target="_blank" rel="noreferrer" className="ww-cta blue ww-share-trigger">
              Watch Stream ↗
            </a>
          )}
          {battle.youtube_replay_link && (
            <a href={battle.youtube_replay_link} target="_blank" rel="noreferrer" className="ww-cta ghost ww-share-trigger">
              YouTube Replay ↗
            </a>
          )}
          <ShareStatz kind="battle" id={String(battleId)} />
        </div>
      </div>

      {/* Battle Stage: the one game area. Live battles stream trades off the vault;
          finished battles offer a replay of the stored trades. The scoreboard below
          stays the only place for art, names, pools and the result. */}
      {(() => {
        const live = battleLive
        const endsAt = battle.created_at && battle.battle_duration
          ? new Date(new Date(battle.created_at).getTime() + battle.battle_duration * 1000).toISOString()
          : null
        return (
          <BattleStage
            battleId={battleId}
            nameA={(battle.artist1_name ?? 'Side A').trim()}
            nameB={(battle.artist2_name ?? 'Side B').trim()}
            photoA={avatar1}
            photoB={avatar2}
            live={live}
            endsAtIso={endsAt}
            startPoolA={p1}
            startPoolB={p2}
            winner={hasRealWinner ? (a1Won ? 'A' : 'B') : null}
            quick={isQuick}
          />
        )
      })()}

      {/* Head-to-Head */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr]">
          {/* Side A */}
          <SidePanel
            name={battle.artist1_name}
            wallet={battle.artist1_wallet}
            profile={profile1}
            musicLink={battle.artist1_music_link}
            artUrl={art1}
            genre={genre1}
            twitterHandle={battle.artist1_twitter ?? profile1?.twitter_handle ?? null}
            pool={p1}
            volume={vol1}
            isWinner={a1Won}
            isLoser={!a1Won}
            settled={isSettled && !isSplitTie && !undecided}
            bonusNote={undecided && paid.level ? 'pools level' : undefined}
            earnings={a1Earn}
            solPrice={solPrice}
            side="left"
          />

          {/* VS divider */}
          <div className="flex sm:flex-col items-center justify-center gap-4 sm:gap-0 px-3 sm:px-5 py-3 sm:py-6 border-y sm:border-y-0 sm:border-x border-border bg-[#0c121c]">
            <span className="font-display font-bold text-2xl text-muted-foreground">VS</span>
            <div className="sm:mt-3 text-center">
              <p className="text-[11px] text-muted-foreground uppercase tracking-widest">Total Vol</p>
              <p className="font-mono text-xs text-white">{formatSol(totalVol)} SOL</p>
              <p className="text-[11px] text-muted-foreground">{solToUsd(totalVol, solPrice)}</p>
            </div>
          </div>

          {/* Side B */}
          <SidePanel
            name={battle.artist2_name}
            wallet={battle.artist2_wallet}
            profile={profile2}
            musicLink={battle.artist2_music_link}
            artUrl={art2}
            genre={genre2}
            twitterHandle={battle.artist2_twitter ?? profile2?.twitter_handle ?? null}
            pool={p2}
            volume={vol2}
            isWinner={!a1Won}
            isLoser={a1Won}
            settled={isSettled && !isSplitTie && !undecided}
            bonusNote={undecided && paid.level ? 'pools level' : undefined}
            earnings={a2Earn}
            solPrice={solPrice}
            side="right"
          />
        </div>

        {/* Volume bars */}
        {totalVol > 0 && (
          <div className="px-5 py-3 border-t border-border">
            <div className="flex items-center gap-2 text-[11px] text-muted-foreground mb-1">
              {/* Side A is wave blue, side B action green (same as the battles feed) */}
              <span className="text-[#7ec1fb]">{Math.round(vol1 / totalVol * 100)}%</span>
              <div className="flex-1 h-1.5 rounded-full bg-[#95fe7c] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#7ec1fb]"
                  style={{ width: `${vol1 / totalVol * 100}%` }}
                />
              </div>
              <span className="text-[#95fe7c]">{Math.round(vol2 / totalVol * 100)}%</span>
            </div>
            <p className="text-[11px] text-muted-foreground text-center">Volume distribution</p>
          </div>
        )}
      </div>

      {/* Quick Battle 3-Factor Result */}
      {isQuick && (isSettled || (outcome === 'none' && !battleLive)) && (
        <div className="rounded-xl border border-[#7ec1fb]/20 bg-card p-5">
          <h2 className="font-display font-bold text-white text-lg mb-4 tracking-wide">
            3-Factor Result
            <span className="text-xs font-normal text-muted-foreground ml-2">Poll · Charts · DJ Wavy — 2 of 3 wins</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Poll */}
            <div className="rounded-lg border border-border bg-[#0c121c] p-3">
              <p className="text-[11px] text-muted-foreground uppercase tracking-widest mb-2">Poll</p>
              {battle.poll_winner ? (
                <>
                  <p className="font-display font-bold text-white text-sm">{factorLabel(battle.poll_winner)}</p>
                  {battle.poll_votes_a != null && battle.poll_votes_b != null && (
                    <p className="text-[11px] text-muted-foreground mt-1 font-mono">
                      {battle.artist1_name}: {battle.poll_votes_a} · {battle.artist2_name}: {battle.poll_votes_b}
                    </p>
                  )}
                </>
              ) : (
                <p className="text-[11px] text-muted-foreground italic">No poll data</p>
              )}
            </div>
            {/* Charts */}
            <div className="rounded-lg border border-border bg-[#0c121c] p-3">
              <p className="text-[11px] text-muted-foreground uppercase tracking-widest mb-2">Charts (SOL)</p>
              {/* Charts = the side with the bigger SOL pool, which is not always the overall winner */}
              <p className="font-display font-bold text-white text-sm">
                {chartsFactor(battle) === 'a' ? battle.artist1_name : chartsFactor(battle) === 'b' ? battle.artist2_name : 'Tie'}
              </p>
              <p className="text-[11px] text-muted-foreground mt-1 font-mono">
                {p1.toFixed(4)} vs {p2.toFixed(4)} SOL
              </p>
            </div>
            {/* DJ Wavy */}
            <div className="rounded-lg border border-border bg-[#0c121c] p-3">
              <p className="text-[11px] text-muted-foreground uppercase tracking-widest mb-2">DJ Wavy</p>
              {battle.dj_wavy_winner ? (
                <>
                  <p className="font-display font-bold text-white text-sm">{factorLabel(battle.dj_wavy_winner)}</p>
                  {battle.dj_wavy_reasoning && (
                    <p className="text-[11px] text-muted-foreground mt-1 leading-relaxed italic line-clamp-3">
                      {battle.dj_wavy_reasoning}
                    </p>
                  )}
                </>
              ) : (
                <p className="text-[11px] text-muted-foreground italic">{noPickWin ? 'No pick, so Charts decide' : 'No DJ Wavy data'}</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Settlement Breakdown */}
      {settlement && (
        <div className="rounded-xl border border-border bg-card p-5">
          <h2 className="font-display font-bold text-white text-lg mb-4 tracking-wide">Settlement Breakdown</h2>
          {undecided && (
            <p className="text-xs text-muted-foreground mb-4">
              {outcome === 'tie' ? 'This battle was a tie.' : 'This battle has no result.'} Payouts go by Charts alone, so {a1Won ? battle.artist1_name : battle.artist2_name}, with the bigger pool, was paid as the winning side.
            </p>
          )}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <SettleBox label="Winning Traders" sub="40% of loser pool" value={settlement.winningTraders} solPrice={solPrice} color="#95fe7c" />
            <SettleBox label="Losing Traders" sub="50% refund" value={settlement.losingTraders} solPrice={solPrice} color="#7ec1fb" />
            <SettleBox label="Winner Artist" sub="5% of loser pool" value={settlement.winningArtist} solPrice={solPrice} color="#95fe7c" />
            <SettleBox label="Loser Artist" sub="2% consolation" value={settlement.losingArtist} solPrice={solPrice} color="#7ec1fb" />
            <SettleBox label="Platform" sub="3% of loser pool" value={settlement.platform} solPrice={solPrice} color="#f2a74b" />
          </div>
          <p className="text-[11px] text-muted-foreground mt-3">
            Loser pool: <span className="text-white font-mono">{formatSol(loserPool)} SOL</span> · Winner pool: <span className="text-white font-mono">{formatSol(winnerPool)} SOL</span>
          </p>
        </div>
      )}

      {/* Artist Profiles */}
      {(profile1 || profile2) && (
        <div className="rounded-xl border border-border bg-card p-5">
          <h2 className="font-display font-bold text-white text-lg mb-4 tracking-wide">Artist Profiles</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {[
              { p: profile1, name: battle.artist1_name, wallet: battle.artist1_wallet, artUrl: art1, isWinner: a1Won, twitterHandle: battle.artist1_twitter ?? profile1?.twitter_handle ?? null },
              { p: profile2, name: battle.artist2_name, wallet: battle.artist2_wallet, artUrl: art2, isWinner: !a1Won, twitterHandle: battle.artist2_twitter ?? profile2?.twitter_handle ?? null },
            ].map(({ p, name, wallet, artUrl: songArt, isWinner, twitterHandle }) => (
              <ArtistProfileCard
                key={wallet ?? name}
                profile={p}
                fallbackName={name}
                wallet={wallet}
                songArt={songArt}
                twitterHandle={twitterHandle}
                isWinner={isWinner && winnerDecided}
              />
            ))}
          </div>
        </div>
      )}

      {/* Trader Payout Guide */}
      {settlement && (
        <div className="rounded-xl border border-border bg-card p-5">
          <h2 className="font-display font-bold text-white text-lg mb-1 tracking-wide">Trader Payout Guide</h2>
          <p className="text-xs text-muted-foreground mb-4">
            How payouts were distributed to traders who held tokens in this battle.
            Traders must manually claim via the <span className="text-white">Withdrawal</span> button on the battle page or at{' '}
            <a href="/claim" className="text-[#7ec1fb] hover:underline">the claim page</a>.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-lg border border-[#95fe7c]/20 bg-[#95fe7c]/5 p-4">
              <p className="text-[11px] font-bold uppercase tracking-widest text-[#95fe7c] mb-2">Winning Side Traders</p>
              <p className="text-xs text-muted-foreground mb-3">
                Each winner&apos;s payout = their proportional share of their own pool + 40% of the loser pool.
              </p>
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Winner pool (own tokens)</span>
                  <span className="font-mono text-white">{formatSol(winnerPool)} SOL</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Bonus from loser pool (40%)</span>
                  <span className="font-mono text-[#95fe7c]">+{formatSol(settlement.winningTraders)} SOL</span>
                </div>
              </div>
              <p className="text-[11px] text-muted-foreground mt-3">
                Formula: <span className="font-mono text-white">(your tokens / total winner tokens) × (winner pool + bonus)</span>
              </p>
            </div>
            <div className="rounded-lg border border-[#7ec1fb]/20 bg-[#7ec1fb]/5 p-4">
              <p className="text-[11px] font-bold uppercase tracking-widest text-[#7ec1fb] mb-2">Losing Side Traders</p>
              <p className="text-xs text-muted-foreground mb-3">
                Losers get 50% of their invested value back as a risk refund.
              </p>
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Loser pool (total invested)</span>
                  <span className="font-mono text-white">{formatSol(loserPool)} SOL</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Refund available (50%)</span>
                  <span className="font-mono text-[#7ec1fb]">{formatSol(settlement.losingTraders)} SOL</span>
                </div>
              </div>
              <p className="text-[11px] text-muted-foreground mt-3">
                Formula: <span className="font-mono text-white">(your tokens / total loser tokens) × loser pool × 0.50</span>
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Platform Revenue */}
      {platform && (
        <div className="rounded-xl border border-border bg-card p-5">
          <h2 className="font-display font-bold text-white text-lg mb-4 tracking-wide">Platform Revenue</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <Stat label={<Tip text="0.5% of all trading volume">Trading Fees</Tip>} value={`${formatSol(platform.tradingFees)} SOL`} sub={solToUsd(platform.tradingFees, solPrice)} />
            <Stat label={<Tip text="3% of the loser pool at settlement">Settlement Bonus</Tip>} value={`${formatSol(platform.settlementBonus)} SOL`} sub={solToUsd(platform.settlementBonus, solPrice)} />
            <Stat label="Total Revenue" value={`${formatSol(platform.totalSol)} SOL`} sub={solToUsd(platform.totalSol, solPrice)} highlight />
          </div>
        </div>
      )}

      {/* Metadata */}
      <div className="rounded-xl border border-border bg-card p-5">
        <h2 className="font-display font-bold text-white text-lg mb-4 tracking-wide">Battle Info</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <MetaRow label="Battle ID" value={String(battleId)} mono />
          <MetaRow label="Status" value={battle.status ?? '—'} />
          {durationSecs !== null && <MetaRow label="Duration" value={fmtDuration(durationSecs)} />}
          {battle.unique_traders != null && <MetaRow label="Unique Traders" value={String(battle.unique_traders)} />}
          {battle.artist1_wallet && (
            <MetaRow label={`${battle.artist1_name} Wallet`} value={battle.artist1_wallet} mono truncate
              solscanAddress={battle.artist1_wallet} />
          )}
          {battle.artist2_wallet && (
            <MetaRow label={`${battle.artist2_name} Wallet`} value={battle.artist2_wallet} mono truncate
              solscanAddress={battle.artist2_wallet} />
          )}
          {battle.wavewarz_wallet && (
            <MetaRow label="WaveWarZ Wallet" value={battle.wavewarz_wallet} mono truncate
              solscanAddress={battle.wavewarz_wallet} />
          )}
          {battle.creator_wallet && (
            <MetaRow label="Creator Wallet" value={battle.creator_wallet} mono truncate
              solscanAddress={battle.creator_wallet} />
          )}
          {battle.quick_battle_queue_id && <MetaRow label="Queue ID" value={battle.quick_battle_queue_id} mono />}
        </div>
      </div>

      {/* Onchain Contract — every account this battle actually lives in on Solana */}
      <div className="rounded-xl border border-border bg-card p-5">
        <div className="flex items-center gap-2 mb-4">
          <h2 className="font-display font-bold text-white text-lg tracking-wide">Onchain Contract</h2>
          <Tip text="Every account below is a deterministic PDA (Program Derived Address) — same seeds the WaveWarZ program itself uses. Nothing here is a guess; view any of them directly on Solscan to verify against the raw account data.">
            <span className="text-[11px] text-muted-foreground border border-border rounded-full w-4 h-4 flex items-center justify-center cursor-help">?</span>
          </Tip>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <MetaRow label="Program" value={`${PROGRAM_ID.toBase58().slice(0, 6)}…${PROGRAM_ID.toBase58().slice(-6)}`} mono
            solscanAddress={PROGRAM_ID.toBase58()} />
          <MetaRow label="Battle Account" value={`${battlePDA.slice(0, 6)}…${battlePDA.slice(-6)}`} mono
            solscanAddress={battlePDA} />
          <MetaRow label="Battle Vault" value={`${vaultPDA.slice(0, 6)}…${vaultPDA.slice(-6)}`} mono
            solscanAddress={vaultPDA} />
          <MetaRow label={`${battle.artist1_name ?? 'Artist A'} Mint`} value={`${artistAMint.slice(0, 6)}…${artistAMint.slice(-6)}`} mono
            solscanAddress={artistAMint} solscanKind="token" />
          <MetaRow label={`${battle.artist2_name ?? 'Artist B'} Mint`} value={`${artistBMint.slice(0, 6)}…${artistBMint.slice(-6)}`} mono
            solscanAddress={artistBMint} solscanKind="token" />
        </div>
      </div>

    </div>
  )
}

// ─── Sub-components ────────────────────────────────────────────────────────────

function SidePanel({
  name, wallet, profile, musicLink, artUrl, genre, twitterHandle,
  pool, volume, isWinner, isLoser, settled,
  earnings, solPrice, side, bonusNote,
}: {
  name: string
  wallet: string | null
  profile: ArtistProfile | null
  musicLink: string | null
  artUrl: string | null
  genre: string | null
  twitterHandle: string | null
  pool: number
  volume: number
  isWinner: boolean
  isLoser: boolean
  settled: boolean
  earnings: { tradingFees: number; settlementBonus: number; totalSol: number } | null
  solPrice: number | null
  side: 'left' | 'right'
  bonusNote?: string
}) {
  // Phones stack the two sides, so both read left-aligned; side by side from sm up.
  const align = side === 'left' ? 'items-start text-left' : 'items-start text-left sm:items-end sm:text-right'
  const badgeSelf = side === 'left' ? 'self-start' : 'self-start sm:self-end'
  const initial = (name ?? '?').charAt(0).toUpperCase()
  // Priority: stored profile picture → Twitter avatar via unavatar → letter fallback
  const pfpUrl = profile?.profile_picture_url ?? (twitterHandle ? `https://unavatar.io/twitter/${twitterHandle}` : null)
  const profileHref = profile?.artist_id ? `/artist/${profile.artist_id}` : wallet ? `/artist/${wallet}` : null

  const avatar = artUrl
    ? <ArtistAvatarImg imgSrc={artUrl} alt={name} initial={initial} containerClassName="w-16 h-16 sm:w-20 sm:h-20 rounded-lg bg-[#0c121c] border border-border flex items-center justify-center overflow-hidden font-display font-bold text-3xl text-[#95fe7c]" imgClassName="w-full h-full rounded-lg object-cover" />
    : pfpUrl
    ? <ArtistAvatarImg imgSrc={pfpUrl} alt={name} initial={initial} containerClassName="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#0c121c] border-2 border-[#95fe7c]/30 flex items-center justify-center overflow-hidden" imgClassName="w-full h-full rounded-full object-cover" />
    : null

  return (
    <div className={`flex flex-col gap-3 p-4 sm:p-5 ${align}`}>
      {/* Avatar — song art (quick) > artist pfp / Twitter avatar (main/community) > letter fallback */}
      {avatar ? (
        profileHref && !artUrl ? <Link href={profileHref}>{avatar}</Link> : avatar
      ) : (
        <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#0c121c] border-2 border-[#95fe7c]/20 flex items-center justify-center">
          <span className="font-display font-bold text-3xl text-[#95fe7c]">{initial}</span>
        </div>
      )}

      {/* Name + winner badge */}
      <div className={`flex flex-col gap-1 ${align}`}>
        {settled && isWinner && (
          <span className={`text-[11px] font-bold uppercase tracking-widest text-[#95fe7c] bg-[#95fe7c]/10 border border-[#95fe7c]/30 px-2 py-0.5 rounded ${badgeSelf}`}>
            WINNER
          </span>
        )}
        {settled && isLoser && (
          <span className={`text-[11px] font-bold uppercase tracking-widest text-muted-foreground bg-white/5 border border-border px-2 py-0.5 rounded ${badgeSelf}`}>
            RUNNER UP
          </span>
        )}
        {musicLink ? (
          <a href={musicLink} target="_blank" rel="noreferrer"
            className="font-display font-bold text-white hover:text-[#7ec1fb] transition-colors text-lg sm:text-xl leading-tight">
            {name} ↗
          </a>
        ) : profileHref ? (
          <Link href={profileHref} className="font-display font-bold text-white hover:text-[#7ec1fb] transition-colors text-lg sm:text-xl leading-tight">
            {name} ↗
          </Link>
        ) : (
          <p className="font-display font-bold text-white text-lg sm:text-xl leading-tight">{name}</p>
        )}
        {genre && (
          <span className="text-[11px] font-bold uppercase tracking-widest px-1.5 py-0.5 rounded bg-[#7ec1fb]/10 text-[#7ec1fb] border border-[#7ec1fb]/20 self-start">
            {genre}
          </span>
        )}
        {wallet && (
          <div className="flex items-center gap-1.5">
            <p className="font-mono text-[11px] text-muted-foreground">{wallet.slice(0, 6)}…{wallet.slice(-4)}</p>
            <SolscanLink address={wallet} />
          </div>
        )}
      </div>

      {/* Pool / Volume stats */}
      <div className={`flex flex-col gap-1 ${align}`}>
        <p className="text-[11px] text-muted-foreground uppercase tracking-widest">Pool</p>
        <p className="font-mono text-sm text-white">{formatSol(pool)} <span className="text-muted-foreground text-xs">SOL</span></p>
        <p className="text-[11px] text-muted-foreground">{solToUsd(pool, solPrice ?? 0)}</p>
      </div>
      <div className={`flex flex-col gap-1 ${align}`}>
        <p className="text-[11px] text-muted-foreground uppercase tracking-widest">Volume</p>
        <p className="font-mono text-sm text-white">{formatSol(volume)} <span className="text-muted-foreground text-xs">SOL</span></p>
        <p className="text-[11px] text-muted-foreground">{solToUsd(volume, solPrice ?? 0)}</p>
      </div>

      {/* Artist earnings — line-item breakdown */}
      {earnings && (
        <div className={`flex flex-col gap-1.5 border-t border-border pt-3 ${align}`}>
          <p className="text-[11px] text-muted-foreground uppercase tracking-widest">
            <Tip text="Paid automatically onchain. Includes 1% trading fee on all volume + settlement bonus from loser pool.">
              Artist Earned
            </Tip>
          </p>
          <div className="flex flex-col gap-0.5 text-[11px] text-muted-foreground">
            <div className="flex justify-between gap-3">
              <span>Trading fees (1%)</span>
              <span className="font-mono text-white">{formatSol(earnings.tradingFees)} SOL</span>
            </div>
            <div className="flex justify-between gap-3">
              <span>Settlement bonus ({bonusNote ?? (isWinner ? '5%' : '2%')})</span>
              <span className="font-mono text-white">{formatSol(earnings.settlementBonus)} SOL</span>
            </div>
          </div>
          <p className="font-mono text-sm text-[#95fe7c]">{formatSol(earnings.totalSol)} <span className="text-muted-foreground text-xs">SOL</span></p>
          <p className="text-[11px] text-muted-foreground">{solToUsd(earnings.totalSol, solPrice ?? 0)}</p>
        </div>
      )}
    </div>
  )
}

function SettleBox({
  label, sub, value, solPrice, color,
}: {
  label: string; sub: string; value: number; solPrice: number | null; color: string
}) {
  return (
    <div className="rounded-lg border border-border bg-[#0c121c] p-3">
      <p className="text-[11px] text-muted-foreground uppercase tracking-widest mb-1 leading-tight">{label}</p>
      <p className="font-mono text-xs font-bold" style={{ color }}>{formatSol(value)} SOL</p>
      <p className="text-[11px] text-muted-foreground">{solToUsd(value, solPrice ?? 0)}</p>
      <p className="text-[11px] text-muted-foreground mt-0.5">{sub}</p>
    </div>
  )
}

function Stat({
  label, value, sub, highlight,
}: {
  label: React.ReactNode; value: string; sub?: string; highlight?: boolean
}) {
  return (
    <div>
      <p className="text-[11px] text-muted-foreground uppercase tracking-widest mb-1">{label}</p>
      <p className={`font-mono text-sm font-bold ${highlight ? 'text-[#95fe7c]' : 'text-white'}`}>{value}</p>
      {sub && <p className="text-[11px] text-muted-foreground">{sub}</p>}
    </div>
  )
}

function MetaRow({
  label, value, mono, truncate, solscanAddress, solscanKind,
}: {
  label: string; value: string; mono?: boolean; truncate?: boolean
  solscanAddress?: string; solscanKind?: 'account' | 'token'
}) {
  return (
    <div className="flex items-start gap-2 flex-wrap">
      <span className="text-muted-foreground shrink-0 w-36">{label}</span>
      <span className={`${mono ? 'font-mono' : ''} text-white ${truncate ? 'truncate min-w-0' : ''}`}>{value}</span>
      {solscanAddress && <SolscanLink address={solscanAddress} kind={solscanKind} />}
    </div>
  )
}

function ArtistProfileCard({
  profile, fallbackName, wallet, songArt, twitterHandle, isWinner,
}: {
  profile: ArtistProfile | null
  fallbackName: string
  wallet: string | null
  songArt: string | null
  twitterHandle: string | null
  isWinner: boolean
}) {
  // Priority: song art (quick) → stored profile picture → Twitter avatar via unavatar → letter fallback
  const pfpUrl = profile?.profile_picture_url ?? (twitterHandle ? `https://unavatar.io/twitter/${twitterHandle}` : null)
  const displayName = profile?.display_name ?? fallbackName
  const profileHref = profile?.artist_id ? `/artist/${profile.artist_id}` : wallet ? `/artist/${wallet}` : null
  const initial = (displayName ?? '?').charAt(0).toUpperCase()
  const imgSrc = songArt ?? pfpUrl
  const rounded = songArt ? 'rounded-lg' : 'rounded-full'
  const borderColor = isWinner ? 'border-[#95fe7c]/40' : 'border-border'

  return (
    <div className={`rounded-lg border p-4 flex gap-4 ${isWinner ? 'border-[#95fe7c]/30 bg-[#95fe7c]/5' : 'border-border bg-[#0c121c]'}`}>
      {/* Avatar */}
      <div className="shrink-0">
        {imgSrc ? (
          (() => {
            const avatar = (
              <ArtistAvatarImg
                imgSrc={imgSrc}
                alt={displayName}
                initial={initial}
                containerClassName={`w-14 h-14 ${rounded} border-2 ${borderColor} flex items-center justify-center overflow-hidden`}
                imgClassName={`w-full h-full ${rounded} object-cover`}
              />
            )
            return profileHref ? <Link href={profileHref}>{avatar}</Link> : avatar
          })()
        ) : (
          <div className={`w-14 h-14 rounded-full flex items-center justify-center border-2 ${isWinner ? 'border-[#95fe7c]/40 bg-[#95fe7c]/10' : 'border-border bg-[#0c121c]'}`}>
            <span className="font-display font-bold text-2xl text-[#95fe7c]">{initial}</span>
          </div>
        )}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1 flex-wrap">
          {profileHref ? (
            <Link href={profileHref} className="font-display font-bold text-white hover:text-[#7ec1fb] transition-colors text-base leading-tight">
              {displayName} ↗
            </Link>
          ) : (
            <p className="font-display font-bold text-white text-base leading-tight">{displayName}</p>
          )}
          {isWinner && (
            <span className="text-[11px] font-bold uppercase tracking-widest text-[#95fe7c] bg-[#95fe7c]/10 border border-[#95fe7c]/30 px-1.5 py-0.5 rounded">
              WINNER
            </span>
          )}
        </div>

        {profile?.bio && (
          <p className="text-xs text-muted-foreground leading-relaxed mb-2 line-clamp-2">{profile.bio}</p>
        )}

        {/* Social links */}
        <div className="flex flex-wrap gap-2">
          {profile?.twitter_handle && (
            <a href={`https://x.com/${profile.twitter_handle}`} target="_blank" rel="noreferrer"
              className="text-[11px] text-[#7ec1fb] hover:text-white transition-colors border border-[#7ec1fb]/20 rounded px-1.5 py-0.5">
              @{profile.twitter_handle}
            </a>
          )}
          {profile?.audius_handle && (
            <a href={`https://audius.co/${profile.audius_handle}`} target="_blank" rel="noreferrer"
              className="text-[11px] text-[#7ec1fb] hover:text-white transition-colors border border-[#7ec1fb]/20 rounded px-1.5 py-0.5">
              Audius ↗
            </a>
          )}
        </div>

        {wallet && !profile?.twitter_handle && !profile?.audius_handle && (
          <div className="flex items-center gap-1.5 mt-1">
            <p className="font-mono text-[11px] text-muted-foreground">{wallet.slice(0, 8)}…{wallet.slice(-6)}</p>
            <SolscanLink address={wallet} />
          </div>
        )}
      </div>
    </div>
  )
}

// React import for ReactNode type
import type React from 'react'
