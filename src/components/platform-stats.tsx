import type React from 'react'
import { solToUsd } from '@/lib/coingecko'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tip } from '@/components/tip'
import type { getGlobalStats } from '@/lib/global-stats'

type Stats = NonNullable<Awaited<ReturnType<typeof getGlobalStats>>>

// Platform Stats cards: total volume, artist payouts, Main Events, Quick Battlez. Shared by the overview and the leaderboards hub.
export function PlatformStats({ stats, solPrice }: { stats: Stats; solPrice: number }) {
  return (
    <section>
      <div className="flex items-center gap-2 mb-3">
        <h2 className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Platform Stats</h2>
        <div className="flex-1 h-px bg-border" />
        <span className="text-[10px] text-muted-foreground font-mono">All time · test battles excluded</span>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label={<Tip text="Total SOL from all buys and sells across every battle, all time. Test battles excluded.">Total Volume</Tip>}
          primary={`${parseFloat(stats.totalVolume.toFixed(2))} SOL`}
          secondary={solToUsd(stats.totalVolume, solPrice)}
          sub={`${stats.totalBattles} battles`}
        />
        <StatCard
          label={<Tip text="1% of trading volume per side, paid per trade. At settlement: winning artist gets 5% of loser pool, losing artist gets 2%. All automatic, instant, onchain." wide>Artist Payouts</Tip>}
          primary={`${parseFloat(stats.totalArtistPayouts.toFixed(2))} SOL`}
          secondary={solToUsd(stats.totalArtistPayouts, solPrice)}
          sub="Instant · automatic"
          highlight
        />
        <StatCard
          label={<Tip text="Our flagship format: 3 rounds, human judge + X poll + SOL vote, livestreamed." wide>Main Events</Tip>}
          primary={`${stats.mainEvents}`}
          sub="3 rounds · judged · livestreamed"
        />
        <StatCard
          label={<Tip text="Song vs song, running 24/7." wide>Quick Battlez</Tip>}
          primary={`${stats.quickBattles}`}
          sub="Song vs song · 24/7"
        />
      </div>
    </section>
  )
}

function StatCard({
  label, primary, secondary, sub, highlight = false,
}: {
  label: React.ReactNode; primary: string; secondary?: string; sub?: string; highlight?: boolean
}) {
  return (
    <Card className={`bg-card border-border anim-fade-up ${highlight ? 'border-[#95fe7c]/35' : ''}`}>
      <CardHeader className="pb-2">
        <CardTitle className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
          {label}
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        {/* Primary value — SOL amount */}
        <p className={`text-2xl font-display font-bold leading-tight ${highlight ? 'text-[#95fe7c]' : 'text-white'}`}>
          {primary}
        </p>
        {/* Secondary — USD equivalent or sub-label */}
        {secondary && (
          <div className="flex items-center gap-1.5 mt-1">
            <span className="text-xs text-muted-foreground">{secondary}</span>
          </div>
        )}
        {/* Sub-label */}
        {sub && (
          <p className="text-[10px] text-muted-foreground/70 mt-2 pt-2 border-t border-border font-mono">
            {sub}
          </p>
        )}
      </CardContent>
    </Card>
  )
}
