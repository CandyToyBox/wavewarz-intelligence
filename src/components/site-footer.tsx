import Link from 'next/link'
import { main } from '@/lib/site'

// Same footer as the redesigned wavewarz.com pages, without "Donate to WaveWarZ" (Candy, 2027-01-02): that button comes back
// when /donate-to-wavewarz can send SOL. Its styles are still in site-shell.css (.ft-donate).
export function SiteFooter() {
  return (
    <footer className="ww-foot">
      <span>&copy; {new Date().getFullYear()} WaveWarZ. Live music battles on Solana.</span>
      <nav aria-label="Footer">
        <a href={main('/')}>Home</a>
        <a href={main('/quick-battles')}>Queue</a>
        <Link href="/leaderboards">Statz</Link>
        <Link href="/claim">Claim</Link>
        <Link href="/privacy">Privacy</Link>
        <Link href="/terms">Terms</Link>
      </nav>
    </footer>
  )
}
