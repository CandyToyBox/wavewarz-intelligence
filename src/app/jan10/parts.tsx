'use client'

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { useRouter } from 'next/navigation'

const pad = (n: number) => String(n).padStart(2, '0')
const tick = (cb: () => void) => { const t = setInterval(cb, 1000); return () => clearInterval(t) }
const nowSeconds = () => Math.floor(Date.now() / 1000)
const DOORS = 15 * 60 // the Space opens shortly before the show, so a reminder is no use by then

// Seconds until the start. null on the server, so the first paint never disagrees with the visitor's clock.
function useLeft(to: string) {
  const now = useSyncExternalStore<number | null>(tick, nowSeconds, () => null)
  return now === null ? null : Math.max(0, Math.floor(Date.parse(to) / 1000) - now)
}

export function Countdown({ to }: { to: string }) {
  const left = useLeft(to)
  const router = useRouter()
  const started = left === 0
  // Ask the server for the live view and keep asking: a visitor's clock can run ahead of ours
  useEffect(() => {
    if (!started) return
    router.refresh()
    const t = setInterval(() => router.refresh(), 5000)
    return () => clearInterval(t)
  }, [started, router])

  if (started) return <p className="j10-starting" role="status">Starting now</p>
  const cells: [string, string][] = left === null
    ? [['--', 'days'], ['--', 'hours'], ['--', 'min'], ['--', 'sec']]
    : [[String(Math.floor(left / 86400)), 'days'], [pad(Math.floor(left / 3600) % 24), 'hours'], [pad(Math.floor(left / 60) % 60), 'min'], [pad(left % 60), 'sec']]
  return (
    <div className="j10-count" role="timer" aria-label="Time until the battle">
      {cells.map(([n, label]) => <div key={label}><b>{n}</b><span>{label}</span></div>)}
    </div>
  )
}

export function SpaceButton({ to, href, live }: { to: string; href: string; live: boolean }) {
  const left = useLeft(to)
  const open = live || (left !== null && left <= DOORS)
  return <a className="ww-cta" href={href} target="_blank" rel="noopener">{open ? 'Join the X Space' : 'Remind me on X'}</a>
}

// Phones only: keeps the one main action in reach after the first screen scrolls away
export function StickyBar({ when, children }: { when: string; children: React.ReactNode }) {
  const [show, setShow] = useState(false)
  useEffect(() => {
    const hero = document.querySelector('.j10-hero .j10-ctas')
    if (!hero) return
    const io = new IntersectionObserver(([e]) => setShow(!e.isIntersecting && e.boundingClientRect.top < 0))
    io.observe(hero)
    return () => io.disconnect()
  }, [])
  return <div className="j10-bar" data-show={show} inert={!show}><p>{when}</p>{children}</div>
}

export function Flyer() {
  const ref = useRef<HTMLVideoElement>(null)
  const [muted, setMuted] = useState(true)
  // Plays only while it is on screen
  useEffect(() => {
    const v = ref.current
    if (!v) return
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) v.pause()
      else if (!still || !v.muted) v.play().catch(() => {})
    }, { threshold: .15 })
    io.observe(v)
    return () => io.disconnect()
  }, [])
  const toggle = () => {
    const v = ref.current
    if (!v) return
    v.muted = !muted
    setMuted(!muted)
    if (muted) v.play().catch(() => {})
  }
  return (
    <div className="j10-flyer">
      <video ref={ref} src="/jan10/flyer.mp4" poster="/jan10/flyer.webp" width={1280} height={720} muted loop playsInline preload="metadata"
        aria-label="Event flyer. HumanZ vs AI, January 10, 7 PM EST. Live in X Spaces, streaming on X, YouTube and Kick." />
      <button type="button" className="j10-round" onClick={toggle} aria-label={muted ? 'Turn flyer sound on' : 'Turn flyer sound off'}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" />{muted ? <path d="m16 9.5 5 5m0-5-5 5" /> : <path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.2 6.5a7.8 7.8 0 0 1 0 11" />}</svg>
      </button>
    </div>
  )
}

// A picture until someone presses play, so the page does not load a YouTube player nobody asked for
export function HowTo({ src, poster, vertical }: { src: string; poster: string; vertical: boolean }) {
  const [on, setOn] = useState(false)
  const frame = useRef<HTMLIFrameElement>(null)
  useEffect(() => { if (on) frame.current?.focus() }, [on])
  return (
    <div className={vertical ? 'j10-video is-vertical' : 'j10-video'}>
      {on ? (
        <iframe ref={frame} src={`${src}?autoplay=1&playsinline=1&rel=0`} title="How to trade on WaveWarZ" allow="accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
      ) : (
        <button type="button" onClick={() => setOn(true)} aria-label="Play video: how to trade on WaveWarZ">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={poster} alt="" loading="lazy" />
          <span className="ww-cta" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16"><path d="M7 4.5v15l12.5-7.5z" fill="currentColor" /></svg>How to trade</span>
        </button>
      )}
    </div>
  )
}

export function Rail({ label, children }: { label: string; children: React.ReactNode }) {
  const ref = useRef<HTMLUListElement>(null)
  const [ends, setEnds] = useState({ start: true, end: false })
  const measure = useCallback(() => {
    const el = ref.current
    if (!el) return
    const next = { start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 }
    setEnds(p => (p.start === next.start && p.end === next.end ? p : next))
  }, [])
  useEffect(() => { measure(); addEventListener('resize', measure); return () => removeEventListener('resize', measure) }, [measure])
  const go = (dir: 1 | -1) => {
    const el = ref.current
    if (!el) return
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollBy({ left: dir * el.clientWidth * .75, behavior: still ? 'auto' : 'smooth' })
  }
  return (
    <div className="j10-rail">
      <ul ref={ref} className="j10-eps" tabIndex={0} aria-label={label} onScroll={measure}>{children}</ul>
      <div className="j10-arrows">
        <button type="button" className="j10-round" aria-label="Earlier episodes" aria-disabled={ends.start} onClick={() => go(-1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14.5 6-6 6 6 6" /></svg></button>
        <button type="button" className="j10-round" aria-label="Later episodes" aria-disabled={ends.end} onClick={() => go(1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9.5 6 6 6-6 6" /></svg></button>
      </div>
    </div>
  )
}

export function ShareButtons({ url, text }: { url: string; text: string }) {
  const [copied, setCopied] = useState<boolean | null>(null)
  useEffect(() => {
    if (!copied) return
    const t = setTimeout(() => setCopied(null), 2400)
    return () => clearTimeout(t)
  }, [copied])
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); setCopied(true) } catch { setCopied(false) }
  }
  const share = async () => {
    if (!navigator.share) return copy()
    try { await navigator.share({ title: 'AI vs HumanZ', text, url }) } catch { /* closed the share sheet */ }
  }
  return (
    <div className="j10-share">
      <button type="button" className="ww-cta" onClick={share}>Share</button>
      <button type="button" className="ww-cta ghost j10-copy" onClick={copy}>{copied ? 'Link copied' : 'Copy link'}</button>
      <a className="ww-cta ghost" target="_blank" rel="noopener" href={`https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`}>Post on X</a>
      <p role="status" className={copied === false ? undefined : 'sr-only'}>{copied ? 'Link copied' : copied === false ? `Copying did not work. Press and hold to copy: ${url}` : ''}</p>
    </div>
  )
}
