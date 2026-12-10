'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { CSSProperties, ReactNode } from 'react'

// Shared top of the internal tools (Hub, Admin). Same header and chips as the public boards.
export function OpsHeader({ kicker, lead, accent, desc, aside }: { kicker: string; lead: string; accent: string; desc?: ReactNode; aside?: ReactNode }) {
  return (
    <header className="ww-bh" style={{ '--acc': '#7ec1fb' } as CSSProperties}>
      <div className="ww-bh-main">
        <p className="ww-bh-k"><i aria-hidden="true" />{kicker}<span className="ww-tag amber" style={{ marginLeft: 6 }}>Internal only</span></p>
        <h1 style={{ fontSize: 'clamp(2rem, 4vw, 2.8rem)' }}>{lead} <span>{accent}</span></h1>
        {desc && <p className="ww-bh-d">{desc}</p>}
      </div>
      {aside}
    </header>
  )
}

export function OpsNav({ links }: { links: { href: string; label: string }[] }) {
  const path = usePathname() || ''
  const on = (href: string) => (href === links[0]?.href ? path === href : path === href || path.startsWith(href + '/'))
  return (
    <nav className="ww-ops-nav" aria-label="Section">
      {links.map(l => (
        <Link key={l.href} href={l.href} className="ww-chip" aria-current={on(l.href) ? 'page' : undefined}>{l.label}</Link>
      ))}
    </nav>
  )
}
