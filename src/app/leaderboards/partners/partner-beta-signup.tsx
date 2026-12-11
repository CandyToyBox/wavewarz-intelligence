'use client'

import { useState, type FormEvent } from 'react'

type Status = 'idle' | 'sending' | 'done' | 'error'

// Email sign-up for the protocol beta. Posts to the site's own forms route (kind "notify"); entries are read in /admin/inbox.
export function PartnerBetaSignup() {
  const [status, setStatus] = useState<Status>('idle')
  const [message, setMessage] = useState('')

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setStatus('sending'); setMessage('')
    try {
      const res = await fetch('/api/public/forms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'notify',
          email: String(form.get('email') ?? ''),
          website: String(form.get('website') ?? ''),
          fields: { channel: String(form.get('interest') ?? 'protocol-beta') },
          source: '/leaderboards/partners',
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok && data.ok) { setStatus('done'); return }
      setStatus('error')
      setMessage(res.status === 429 ? 'Too many tries from this connection. Please try again in an hour.' : 'That email did not go through. Check it and try again.')
    } catch {
      setStatus('error'); setMessage('Could not reach the server. Please try again.')
    }
  }

  if (status === 'done') {
    return <p className="text-sm text-white" role="status">Thanks. We will email you when the protocol beta opens.</p>
  }

  return (
    <form onSubmit={submit} className="space-y-3" noValidate>
      <div className="flex flex-col sm:flex-row gap-3">
        <label className="sr-only" htmlFor="pb-email">Email address</label>
        <input
          id="pb-email" name="email" type="email" required autoComplete="email" placeholder="you@yourplatform.com"
          className="flex-1 min-h-[44px] rounded-full border border-border bg-[#080b11] px-4 text-sm text-white placeholder:text-muted-foreground focus:outline-none focus:border-[#2dd4bf]"
        />
        <label className="sr-only" htmlFor="pb-interest">I am interested as</label>
        <select
          id="pb-interest" name="interest" defaultValue="protocol-beta"
          className="min-h-[44px] rounded-full border border-border bg-[#080b11] px-4 text-sm text-white focus:outline-none focus:border-[#2dd4bf]"
        >
          <option value="protocol-beta">Tell me when the beta opens</option>
          <option value="protocol-early-beta">I want to be in the early beta</option>
        </select>
        {/* Honeypot: people never see or fill this in */}
        <input name="website" type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
        <button type="submit" className="ww-cta" disabled={status === 'sending'}>
          {status === 'sending' ? 'Sending' : 'Notify me'}
        </button>
      </div>
      <p className="text-[11px] text-muted-foreground">We only use your email to write about the protocol beta. Reply to any message to be removed.</p>
      {status === 'error' && <p className="text-sm text-[#f2a74b]" role="alert">{message}</p>}
    </form>
  )
}
