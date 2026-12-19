'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function AdminLoginPage() {
  const [secret, setSecret] = useState('')
  const [error, setError] = useState(false)
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(false)
    const res = await fetch('/api/admin/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret }),
    })
    if (res.ok) {
      router.push('/admin')
      router.refresh()
    } else {
      setError(true)
      setLoading(false)
    }
  }

  return (
    <div className="min-h-[70vh] flex items-center justify-center">
      <div className="w-full max-w-sm">
        <div className="ww-op p-8">
          <div className="mb-6 text-center">
            <p className="ww-op-k mb-2">WaveWarZ</p>
            <h1 className="text-3xl font-display font-bold text-white tracking-wide">
              Admin <span className="text-[#95fe7c]">Portal</span>
            </h1>
            <p className="text-xs text-muted-foreground mt-2">Internal access only</p>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <input
              type="password"
              value={secret}
              onChange={e => setSecret(e.target.value)}
              placeholder="Enter admin secret"
              aria-label="Admin secret"
              autoComplete="current-password"
              aria-invalid={error || undefined}
              aria-describedby={error ? 'admin-err' : undefined}
              className="w-full bg-[#070a10] border border-border rounded-lg px-4 py-3 text-sm text-white placeholder:text-muted-foreground focus:outline-none focus:border-[#95fe7c]/50 transition-colors"
              autoFocus
            />
            {error && (
              <p id="admin-err" role="alert" className="text-xs text-[#ff8a7a] text-center">That secret is not right. Check it and try again.</p>
            )}
            <button
              type="submit"
              disabled={loading || !secret}
              className="w-full bg-[#95fe7c] hover:bg-[#b6ffa4] disabled:opacity-40 text-[#06090f] font-bold text-sm rounded-lg py-3 transition-colors font-display tracking-wide"
            >
              {loading ? 'Verifying…' : 'Enter Portal'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
