import { getPartnerLeaderboard, type PartnerArena } from '@/lib/leaderboards/partners'
import { getBattleAddress } from '@/lib/solana/pda'
import { formatSol } from '@/lib/wavewarz-math'
import { LeaderboardNav } from '@/app/leaderboards/leaderboard-nav'
import { RankPanel, RankRow, RankEmpty } from '@/components/rank-list'
import { RANK_ICONS } from '@/components/rank-icons'
import { BoardHead, BoardFigure } from '@/app/leaderboards/board-head'
import { board } from '@/app/leaderboards/boards'
import { PartnerBetaSignup } from './partner-beta-signup'
import type { CSSProperties } from 'react'
import type { Metadata } from 'next'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Partner Arenas',
  description: 'Partner arenas running battles on the WaveWarZ program, ranked by battles and SOL paid out onchain.',
}

const ACCENT = board('partners').accent

const MODE_LABEL: Record<PartnerArena['listingMode'], string> = {
  main: 'Listed with WaveWarZ',
  partner: 'Partner listing',
  off: 'Not listed yet',
}

// Who is behind an arena, where the registry has no field for it. Keyed by operator id.
const ARENA_ABOUT: Record<string, string> = {
  'arena-demo': 'Run by The ZAO, the creator community where the WaveWarZ project was first incubated',
}

// The registry's `home` may be a bare domain or a note such as "not public".
function homeUrl(home: string | null): string | null {
  if (!home || /\s/.test(home) || !home.includes('.')) return null
  return /^https?:\/\//.test(home) ? home : `https://${home}`
}

function shortDate(iso: string | null) {
  if (!iso) return '–'
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
}

export default async function PartnerLeaderboardPage() {
  const { arenas, battles } = await getPartnerLeaderboard()
  const nameById = new Map(arenas.map(a => [a.id, a.name]))
  const recent = battles.slice(0, 50)
  const theZao = arenas.some(a => a.id === 'arena-demo')

  return (
    <div className="space-y-6">
      <LeaderboardNav />

      <BoardHead k="partners" aside={<BoardFigure label="Arenas" value={arenas.length} unit={arenas.length === 1 ? 'arena' : 'arenas'} />}>
        Arenas that run battles on the WaveWarZ program. Ranked by battles, then SOL paid out onchain. Test battles excluded.
      </BoardHead>

      <section className="ww-note" style={{ '--acc': ACCENT } as CSSProperties} aria-labelledby="pb-h">
        <p className="ww-bh-k" id="pb-h"><i aria-hidden="true" />The protocol</p>
        <p>
          This board is for the WaveWarZ protocol, the open battle standard underneath the platform. When it goes live it will be open to
          every platform, not only WaveWarZ: any arena can run battles on it and appear here. Want in early? Leave your email and we will write
          when the beta opens, or sign up to be part of the early beta.
        </p>
        {theZao && (
          <p className="mt-3">
            The ZAO WaveWarZ Arena is run by <a href="https://thezao.com" target="_blank" rel="noopener noreferrer" className="underline">The ZAO</a>, the creator community where the WaveWarZ project was first incubated. Its community battles are created at{' '}
            <a href="https://test.wavewarz.info" target="_blank" rel="noopener noreferrer" className="underline">test.wavewarz.info</a>.
          </p>
        )}
        <div className="mt-4"><PartnerBetaSignup /></div>
      </section>

      <RankPanel icon={RANK_ICONS.partners} title="Arenas" sub="Ranked by battles, then SOL paid out">
        {arenas.map((a, i) => {
          const url = homeUrl(a.home)
          const about = ARENA_ABOUT[a.id]
          return (
            <RankRow
              key={a.id} rank={i + 1} art={null}
              href={url ?? undefined} external={!!url}
              title={a.name}
              sub={[about, url ? a.home!.replace(/^https?:\/\//, '') : null].filter(Boolean).join(' · ') || MODE_LABEL[a.listingMode]}
              extras={[{ k: 'Listing', v: MODE_LABEL[a.listingMode] }, { k: 'Paid out', v: `${formatSol(a.paidOutSol)} SOL` }, { k: 'Last battle', v: shortDate(a.lastBattleAt) }]}
              stat={a.battles} small={a.battles === 1 ? 'Battle' : 'Battles'}
            />
          )
        })}
        {arenas.length === 0 && <RankEmpty>No partner arenas yet.</RankEmpty>}
      </RankPanel>

      <RankPanel icon={RANK_ICONS.partners} title="Partner battles" sub={`Newest first${battles.length > recent.length ? `, latest ${recent.length} of ${battles.length}` : ''}`}>
        {recent.map((b, i) => (
          <RankRow
            key={b.battleId} rank={i + 1} art={null}
            href={b.source === 'main' ? `/battles/${b.battleId}` : `https://solscan.io/account/${getBattleAddress(b.battleId).toBase58()}`}
            external={b.source !== 'main'}
            title={<span className="font-mono">{b.battleId}</span>}
            sub={`${nameById.get(b.operatorId) ?? b.operatorId} · started ${shortDate(b.startedAt)} (UTC)`}
            stat={b.settled ? `${formatSol(b.paidOutSol)} SOL` : 'Not settled'} small="Paid out"
          />
        ))}
        {recent.length === 0 && <RankEmpty>No partner battles yet.</RankEmpty>}
      </RankPanel>
    </div>
  )
}
