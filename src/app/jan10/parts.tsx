'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'

const pad = (n: number) => String(n).padStart(2, '0')
const tick = (cb: () => void) => { const t = setInterval(cb, 1000); return () => clearInterval(t) }
const nowSeconds = () => Math.floor(Date.now() / 1000)

export function Countdown({ to }: { to: string }) {
  // null on the server, so the first paint never disagrees with the visitor's clock
  const now = useSyncExternalStore<number | null>(tick, nowSeconds, () => null)
  const left = now === null ? null : Math.max(0, Math.floor(Date.parse(to) / 1000) - now)
  const cells: [string, string][] = left === null
    ? [['--', 'days'], ['--', 'hours'], ['--', 'min'], ['--', 'sec']]
    : [[String(Math.floor(left / 86400)), 'days'], [pad(Math.floor(left / 3600) % 24), 'hours'], [pad(Math.floor(left / 60) % 60), 'min'], [pad(left % 60), 'sec']]

  // Doors just opened: load the live version of the page
  const started = left === 0
  const wasWaiting = useRef(false)
  useEffect(() => {
    if (left !== null && left > 0) wasWaiting.current = true
    if (started && wasWaiting.current) location.reload()
  }, [left, started])

  return (
    <div className="j10-count" role="timer" aria-label="Time until the battle">
      {cells.map(([n, label]) => <div key={label}><b>{n}</b><span>{label}</span></div>)}
    </div>
  )
}

export function Flyer() {
  const ref = useRef<HTMLVideoElement>(null)
  const [muted, setMuted] = useState(true)
  useEffect(() => {
    const v = ref.current
    if (v && !matchMedia('(prefers-reduced-motion: reduce)').matches) v.play().catch(() => {})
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
      <video ref={ref} src="/jan10/flyer.mp4" poster="/jan10/flyer.jpg" width={1280} height={720} muted loop playsInline preload="metadata"
        aria-label="Event flyer. HumanZ vs AI, January 10, 7 PM EST. Live in X Spaces, streaming on X, YouTube and Kick." />
      <button type="button" className="ww-cta ghost" onClick={toggle}>{muted ? 'Sound on' : 'Sound off'}</button>
    </div>
  )
}

export function ShareButtons({ url, text }: { url: string; text: string }) {
  const [msg, setMsg] = useState('')
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); setMsg('Link copied') } catch { setMsg(url) }
  }
  const share = async () => {
    if (!navigator.share) return copy()
    try { await navigator.share({ title: 'AI vs HumanZ', text, url }) } catch { /* closed the share sheet */ }
  }
  return (
    <div className="j10-share">
      <button type="button" className="ww-cta" onClick={share}>Share</button>
      <button type="button" className="ww-cta ghost" onClick={copy}>Copy link</button>
      <a className="ww-cta ghost" target="_blank" rel="noopener" href={`https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`}>Post on X</a>
      <p role="status">{msg}</p>
    </div>
  )
}
