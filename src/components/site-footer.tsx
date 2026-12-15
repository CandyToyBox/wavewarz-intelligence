import Link from 'next/link'
import { main } from '@/lib/site'

// Same footer as the redesigned wavewarz.com pages.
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
        <a className="ft-donate" href={main('/donate-to-wavewarz')}><svg className="coin" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="10.5" fill="#0b1018" stroke="currentColor" strokeWidth="1.6" /><circle cx="12" cy="12" r="7.4" fill="none" stroke="currentColor" strokeOpacity=".55" strokeWidth="1.2" /><path d="M12 6.6l1.5 3.9 3.9 1.5-3.9 1.5L12 17.4l-1.5-3.9L6.6 12l3.9-1.5z" fill="currentColor" /></svg><span>Donate to WaveWarZ</span></a>
      </nav>
    </footer>
  )
}
