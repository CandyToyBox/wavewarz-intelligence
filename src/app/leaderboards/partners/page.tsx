import { getPartnerLeaderboard, type PartnerArena } from '@/lib/leaderboards/partners'
import { getBattleAddress } from '@/lib/solana/pda'
import { formatSol } from '@/lib/wavewarz-math'
import { Badge } from '@/components/ui/badge'
import { Tip } from '@/components/tip'
import { SolscanLink } from '@/components/solscan-link'
import { LeaderboardNav } from '@/app/leaderboards/leaderboard-nav'
import Link from 'next/link'
import { PartnerBetaSignup } from './partner-beta-signup'
import type { CSSProperties } from 'react'
import type { Metadata } from 'next'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Partner Arenas — WaveWarZ Intelligence',
  description: 'Partner arenas running battles on the WaveWarZ program, ranked by battles and SOL paid out onchain.',
}

const ACCENT = '#2dd4bf'

const MODE_LABEL: Record<PartnerArena['listingMode'], { label: string; tip: string }> = {
  main: { label: 'Listed with WaveWarZ', tip: 'This arena\'s battles are in the main battle list and count in WaveWarZ totals.' },
  partner: { label: 'Partner listing', tip: 'Battles are read from chain into a separate list. They never count in WaveWarZ totals.' },
  off: { label: 'Not listed yet', tip: 'Registered, but its battles are not listed yet.' },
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

  return (
    <div className="space-y-6">
      <LeaderboardNav />

      <div>
        <div className="flex items-center gap-3 flex-wrap">
          <h1 className="text-4xl font-rajdhani font-bold text-white tracking-tight">
            Partner <span style={{ color: ACCENT }}>Arenas</span>
          </h1>
          <Badge className="bg-teal-400/20 text-teal-300 border border-teal-400/40 text-[10px] font-bold tracking-widest">
            PARTNERS
          </Badge>
          <span className="text-xs text-muted-foreground ml-auto">{arenas.length} arenas</span>
        </div>
        <p className="text-muted-foreground text-sm mt-1">
          Arenas that run battles on the WaveWarZ program. Ranked by battles, then SOL paid out onchain. Test battles excluded.
        </p>
      </div>

      <section className="ww-note" style={{ '--acc': ACCENT } as CSSProperties} aria-labelledby="pb-h">
        <p className="ww-bh-k" id="pb-h"><i aria-hidden="true" />The protocol</p>
        <p>
          This board is for the WaveWarZ protocol, the open battle standard underneath the platform. When it goes live it will be open to
          every platform, not only WaveWarZ: any arena can run battles on it and appear here. Want in early? Leave your email and we will write
          when the beta opens, or sign up to be part of the early beta.
        </p>
        <div className="mt-4"><PartnerBetaSignup /></div>
      </section>

      <div className="rounded-xl border border-border overflow-x-auto">
        <table className="w-full text-sm min-w-[480px]">
          <thead>
            <tr className="border-b border-border bg-[#111827]">
              <th className="text-left px-3 sm:px-4 py-3 text-[10px] text-muted-foreground uppercase tracking-widest w-10">#</th>
              <th className="text-left px-3 sm:px-4 py-3 text-[10px] text-muted-foreground uppercase tracking-widest">Arena</th>
              <th className="text-left px-3 sm:px-4 py-3 text-[10px] text-muted-foreground uppercase tracking-widest hidden md:table-cell">
                <Tip text="Where this arena's battles are kept.">Listing</Tip>
              </th>
              <th className="text-right px-3 sm:px-4 py-3 text-[10px] text-muted-foreground uppercase tracking-widest">
                <Tip text="Battles run by this arena.">Battles</Tip>
              </th>
              <th className="text-right px-3 sm:px-4 py-3 text-[10px] text-muted-foreground uppercase tracking-widest">
                <Tip text="Total SOL paid out at settlement, read from each battle account onchain.">Paid out</Tip>
              </th>
              <th className="text-right px-3 sm:px-4 py-3 text-[10px] text-muted-foreground uppercase tracking-widest hidden md:table-cell">Last battle</th>
            </tr>
          </thead>
          <tbody>
            {arenas.map((a, i) => (
              <tr key={a.id} className="border-b border-border/50 hover:bg-white/[0.02] transition-colors">
                <td className="px-3 sm:px-4 py-3 font-mono text-xs text-muted-foreground">{i + 1}</td>
                <td className="px-3 sm:px-4 py-3">
                  <p className="font-rajdhani font-bold text-white text-sm sm:text-base leading-tight">{a.name}</p>
                  {homeUrl(a.home) ? (
                    <a href={homeUrl(a.home)!} target="_blank" rel="noreferrer" className="text-[10px] text-[#7ec1fb] hover:underline break-all">
                      {a.home!.replace(/^https?:\/\//, '')}
                    </a>
                  ) : null}
                </td>
                <td className="px-3 sm:px-4 py-3 hidden md:table-cell">
                  <Tip text={MODE_LABEL[a.listingMode].tip}>
                    <span className="text-xs text-muted-foreground">{MODE_LABEL[a.listingMode].label}</span>
                  </Tip>
                </td>
                <td className="px-3 sm:px-4 py-3 text-right font-rajdhani font-bold text-white">{a.battles}</td>
                <td className="px-3 sm:px-4 py-3 text-right">
                  <p className="font-mono text-xs"><span style={{ color: ACCENT }}>{formatSol(a.paidOutSol)}</span> <span className="text-muted-foreground">SOL</span></p>
                </td>
                <td className="px-3 sm:px-4 py-3 text-right text-muted-foreground text-xs hidden md:table-cell">{shortDate(a.lastBattleAt)}</td>
              </tr>
            ))}
            {arenas.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-12 text-center text-muted-foreground">No partner arenas yet.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div>
        <h2 className="text-2xl font-rajdhani font-bold text-white tracking-tight">Partner battles</h2>
        <p className="text-muted-foreground text-sm mt-1">Newest first{battles.length > recent.length ? `, latest ${recent.length} of ${battles.length}` : ''}.</p>
      </div>

      <div className="rounded-xl border border-border overflow-x-auto">
        <table className="w-full text-sm min-w-[480px]">
          <thead>
            <tr className="border-b border-border bg-[#111827]">
              <th className="text-left px-3 sm:px-4 py-3 text-[10px] text-muted-foreground uppercase tracking-widest">Battle</th>
              <th className="text-left px-3 sm:px-4 py-3 text-[10px] text-muted-foreground uppercase tracking-widest">Arena</th>
              <th className="text-left px-3 sm:px-4 py-3 text-[10px] text-muted-foreground uppercase tracking-widest hidden md:table-cell">Started (UTC)</th>
              <th className="text-right px-3 sm:px-4 py-3 text-[10px] text-muted-foreground uppercase tracking-widest">Paid out</th>
            </tr>
          </thead>
          <tbody>
            {recent.map(b => (
              <tr key={b.battleId} className="border-b border-border/50 hover:bg-white/[0.02] transition-colors">
                <td className="px-3 sm:px-4 py-3">
                  <div className="flex items-center gap-2">
                    {b.source === 'main' ? (
                      <Link href={`/battles/${b.battleId}`} className="font-mono text-xs text-white hover:text-[#95fe7c] transition-colors">{b.battleId}</Link>
                    ) : (
                      <span className="font-mono text-xs text-white">{b.battleId}</span>
                    )}
                    <SolscanLink address={getBattleAddress(b.battleId).toBase58()} label="↗" className="!px-1 !py-0 !border-0" />
                  </div>
                </td>
                <td className="px-3 sm:px-4 py-3 text-xs text-muted-foreground">{nameById.get(b.operatorId) ?? b.operatorId}</td>
                <td className="px-3 sm:px-4 py-3 text-xs text-muted-foreground hidden md:table-cell">{shortDate(b.startedAt)}</td>
                <td className="px-3 sm:px-4 py-3 text-right">
                  {b.settled ? (
                    <p className="font-mono text-xs"><span style={{ color: ACCENT }}>{formatSol(b.paidOutSol)}</span> <span className="text-muted-foreground">SOL</span></p>
                  ) : (
                    <span className="text-xs text-muted-foreground">Not settled</span>
                  )}
                </td>
              </tr>
            ))}
            {recent.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-12 text-center text-muted-foreground">No partner battles yet.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
