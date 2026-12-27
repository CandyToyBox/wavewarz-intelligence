'use client'

import { useActionState } from 'react'
import { setConsentStatus } from './actions'

export function SignatureActions({ id, handle, code, status }: { id: string; handle: string; code: string; status: string }) {
  const [state, action, busy] = useActionState(setConsentStatus, {})
  if (status !== 'pending' && status !== 'confirmed') return null
  return (
    <form action={action} className="mt-3 flex flex-wrap items-center gap-2">
      <input type="hidden" name="id" value={id} />
      {status === 'pending' ? (
        <>
          <a className="ww-chip" target="_blank" rel="noopener noreferrer" href={`https://x.com/search?f=live&q=${encodeURIComponent(`from:${handle} "${code}"`)}`}>Find the post</a>
          <input name="proof" type="url" aria-label={`Link to the post from @${handle}`} placeholder={`https://x.com/${handle}/status/...`} className="min-h-[38px] min-w-0 flex-1 basis-60 rounded-lg border border-border bg-input px-3 text-base text-white" />
          <button name="to" value="x_post" disabled={busy} className="ww-chip">Confirm post</button>
          <button name="to" value="x_dm" disabled={busy} className="ww-chip">Code came by DM</button>
          <button name="to" value="rejected" disabled={busy} className="ww-chip">Not them</button>
        </>
      ) : (
        <button name="to" value="withdrawn" disabled={busy} className="ww-chip">They took it back</button>
      )}
      {state.error && <p role="alert" className="w-full text-sm text-[#f2a74b]">{state.error}</p>}
    </form>
  )
}
