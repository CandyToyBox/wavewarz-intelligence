import type { CSSProperties, ReactNode } from 'react'

// The same page header as the leaderboards (.ww-bh in site-shell.css): small mono kicker, big title with a coloured
// second word, one line under it. Server component, no state. Use it at the top of any plain page.
export function PageHead({ kicker, lead, accent, desc, color = '#95fe7c' }: { kicker: string; lead: string; accent?: string; desc?: ReactNode; color?: string }) {
  return (
    <header className="ww-bh" style={{ '--acc': color } as CSSProperties}>
      <div className="ww-bh-main">
        <p className="ww-bh-k"><i aria-hidden="true" />{kicker}</p>
        <h1>{lead}{accent && <> <span>{accent}</span></>}</h1>
        {desc && <p className="ww-bh-d">{desc}</p>}
      </div>
    </header>
  )
}
