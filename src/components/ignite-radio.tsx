'use client'

import { useState } from 'react'
import { WwIcon } from '@/components/ww-icon'
import { usePathname } from 'next/navigation'

export function IgniteRadio() {
  const [dismissed, setDismissed] = useState(false)
  const pathname = usePathname() ?? ''

  // Not on the artist Playbook: it would cover the Submit buttons. Not on /jan10: it would play over the show.
  if (dismissed || pathname.startsWith('/playbook') || pathname.startsWith('/consent') || pathname.startsWith('/jan10')) return null

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50" style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>
      <div className="relative">
        <button
          onClick={() => setDismissed(true)}
          className="absolute top-1 right-2 z-10 w-6 h-6 flex items-center justify-center rounded-full bg-black/60 text-white/60 hover:text-white hover:bg-black/80 transition-colors text-xs"
          aria-label="Close radio"
        >
          <WwIcon name="ui-close" size={12} />
        </button>
        <iframe
          src="https://igniteradio.xyz/embed/?skin=dark&accent=%2395fe7c&radius=none&size=compact"
          title="Ignite Radio Player"
          width="100%"
          height="120"
          loading="lazy"
          allow="autoplay; encrypted-media"
          referrerPolicy="strict-origin-when-cross-origin"
          style={{ border: 0, maxWidth: '100%', background: 'transparent', display: 'block' }}
        />
      </div>
    </div>
  )
}
