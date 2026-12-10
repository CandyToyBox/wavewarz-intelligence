import Link from 'next/link'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { DJWavyModel } from '@/components/dj-wavy-model'
import { OutboundLink } from '@/components/outbound-link'
import { main } from '@/lib/site'

// Meet DJ Wavy, the AI judge. Shared by the overview and the leaderboards hub.
export function DjWavyCard() {
  return (
      <section className="rounded-2xl border border-[#95fe7c]/20 bg-[#95fe7c]/5 p-6 md:p-8 grid grid-cols-1 md:grid-cols-[minmax(0,220px)_1fr] gap-6 md:gap-8 items-center">
        <div className="mx-auto md:mx-0 w-48 h-48 md:w-full md:h-56 rounded-xl bg-black/20 border border-[#95fe7c]/20 overflow-hidden">
          <DJWavyModel className="w-full h-full" />
        </div>
        <div className="space-y-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#95fe7c] mb-1">Your AI Judge</p>
            <h2 className="text-3xl font-display font-bold text-white">Meet DJ Wavy</h2>
          </div>
          <p className="text-[#b6c3d1] leading-relaxed max-w-2xl">
            DJ Wavy is the third factor in every Quick Battle verdict — Poll + Charts (SOL) + DJ Wavy, 2 of 3 wins. He listens to every track that steps into the arena and calls it like he hears it.
          </p>
          <p className="text-[#8d9bb0] leading-relaxed max-w-2xl text-sm">
            Want his take on your own track before you battle? Get a 1 on 1 with DJ Wavy on wavewarz.com: pick two songs, and he scores both, picks one and says what to fix. Both artists get paid. Or pull him up in AR and take a photo with him, right from your phone.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <OutboundLink href={main('/dj-wavy/create')} className="ww-cta">
              Get a DJ Wavy Breakdown <ArrowRight size={15} aria-hidden="true" />
            </OutboundLink>
            <a href="https://ar.illust.space/web/AttaBotty/djwavy" target="_blank" rel="noreferrer" className="ww-cta ghost">
              Photo with DJ Wavy (AR) <ArrowUpRight size={15} aria-hidden="true" />
            </a>
            <Link href="/leaderboards/songs" className="ww-cta ghost">
              His picks on the song charts <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
  )
}
