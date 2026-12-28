'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { CONSENT_CONFIRMS, CONSENT_OPTIONS, OPTIONS_INTRO, type ConfirmKey, type OptionKey } from '@/lib/consent/text'
import { LINEUP, type Team } from '@/lib/consent/lineup'
import { MAX_NAME, MAX_NOTES, cleanHandle, confirmPostText } from '@/lib/consent/logic'

const OTHER = '_other'
const TEAMS: { team: Team; label: string }[] = [{ team: 'HumanZ', label: 'Team HumanZ' }, { team: 'AI', label: 'Team AI' }, { team: 'crew', label: 'WaveWarZ team' }]

const ERRORS: Record<string, string> = {
  closed: 'This form is not open yet.',
  text_changed: 'The consent text was updated while you were reading. Reload the page and read it again.',
  rate_limited: 'Too many signatures came from this connection in the last hour. Try again later.',
}
const FIELD_ERRORS: Record<string, string> = {
  handle: 'Pick your X handle, or type it.',
  name: 'Type your name to sign.',
  agree: 'Tick this to sign.',
  adult: 'You must be 18 or older to sign.',
  authorized: 'Tick this to sign.',
}

type Done = { code: string; handle: string }

export function ConsentForm({ open, version, sha256, text }: { open: boolean; version: string; sha256: string; text: string }) {
  const [pick, setPick] = useState('')
  const [typed, setTyped] = useState('')
  const [name, setName] = useState('')
  const [notes, setNotes] = useState('')
  const [website, setWebsite] = useState('')
  const [options, setOptions] = useState<Record<OptionKey, boolean>>({ music: false, aiArt: false })
  const [confirms, setConfirms] = useState<Record<ConfirmKey, boolean>>({ agree: false, adult: false, authorized: false })
  const [bad, setBad] = useState<string[]>([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState<Done | null>(null)
  const doneRef = useRef<HTMLHeadingElement>(null)
  const formRef = useRef<HTMLFormElement>(null)

  useEffect(() => { if (done) doneRef.current?.focus() }, [done])
  useEffect(() => {
    if (bad.length) formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  }, [bad])

  const person = LINEUP.find(p => p.handle === pick)
  const handle = pick === OTHER ? cleanHandle(typed) : pick || null

  const missing = [
    ...(handle ? [] : ['handle']),
    ...(name.trim().length >= 2 ? [] : ['name']),
    ...CONSENT_CONFIRMS.filter(c => !confirms[c.key]).map(c => c.key),
  ]
  // A field stops being marked as soon as it is filled in
  const isBad = (k: string) => bad.includes(k) && missing.includes(k)

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (busy) return
    setError('')
    setBad(missing)
    if (missing.length) return
    setBusy(true)
    try {
      const res = await fetch('/api/consent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ handle, name, notes, options, ...confirms, version, sha256, website }),
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok && data.ok) setDone({ code: data.code, handle: data.handle })
      else {
        if (Array.isArray(data.fields)) setBad(data.fields)
        setError(ERRORS[data.error] ?? 'Your signature was not saved. Try again in a minute.')
      }
    } catch {
      setError('Your signature was not saved. Check your connection and try again.')
    } finally {
      setBusy(false)
    }
  }

  if (done) {
    const choices = CONSENT_OPTIONS.map(o => `${o.label}: ${options[o.key] ? 'yes' : 'no'}`)
    return <Finish done={done} doneRef={doneRef} copy={[
      text, '', 'MY ANSWERS', `X handle: @${done.handle}`, `Signed by: ${name.trim()}`, ...choices,
      ...(notes.trim() ? [`Notes: ${notes.trim()}`] : []), `Code: ${done.code}`, `Signed: ${new Date().toISOString()}`, `Text fingerprint: ${sha256}`,
    ].join('\n')} />
  }

  const err = (k: string) => isBad(k) && <span className="cf-err" id={`cf-${k}-err`}>{FIELD_ERRORS[k]}</span>
  const aria = (k: string) => (isBad(k) ? { 'aria-invalid': true, 'aria-describedby': `cf-${k}-err` } : {})

  return (
    <form className="cf-form" onSubmit={submit} noValidate ref={formRef}>
      <h2>Sign</h2>

      <div className="cf-field">
        <label htmlFor="cf-handle">Your X handle</label>
        <div className="cf-pick">
          <select id="cf-handle" value={pick} onChange={e => setPick(e.target.value)} {...(pick === OTHER ? {} : aria('handle'))}>
            <option value="">Choose your name</option>
            {TEAMS.map(t => (
              <optgroup key={t.team} label={t.label}>
                {LINEUP.filter(p => p.team === t.team).map(p => <option key={p.handle} value={p.handle}>{p.name} (@{p.handle})</option>)}
              </optgroup>
            ))}
            <option value={OTHER}>I am not on this list</option>
          </select>
          {person && person.team !== 'crew' && <span className={`ww-tag ${person.team === 'AI' ? 'green' : 'blue'}`}>{person.team === 'AI' ? 'Team AI' : 'Team HumanZ'}</span>}
        </div>
        {pick === OTHER && (
          <input
            type="text" aria-label="Type your X handle" placeholder="@yourhandle" value={typed} onChange={e => setTyped(e.target.value)}
            autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={100} {...aria('handle')}
          />
        )}
        {err('handle')}
      </div>

      <fieldset className="cf-field">
        <legend>Optional choices</legend>
        <p className="cf-hint">{OPTIONS_INTRO}</p>
        {CONSENT_OPTIONS.map(o => (
          <label key={o.key} className="cf-check">
            <input type="checkbox" checked={options[o.key]} onChange={e => setOptions({ ...options, [o.key]: e.target.checked })} />
            <span><b>{o.label}</b>{o.text}</span>
          </label>
        ))}
      </fieldset>

      <div className="cf-field">
        <label htmlFor="cf-notes">Notes <i>optional</i></label>
        <p className="cf-hint" id="cf-notes-hint">Covers, samples, or a clip you do not want used.</p>
        <textarea id="cf-notes" rows={3} maxLength={MAX_NOTES} value={notes} onChange={e => setNotes(e.target.value)} aria-describedby="cf-notes-hint" />
      </div>

      <fieldset className="cf-field">
        <legend>Confirm</legend>
        {CONSENT_CONFIRMS.map(c => (
          <div key={c.key}>
            <label className="cf-check">
              <input type="checkbox" checked={confirms[c.key]} onChange={e => setConfirms({ ...confirms, [c.key]: e.target.checked })} {...aria(c.key)} />
              <span>{c.text}</span>
            </label>
            {err(c.key)}
          </div>
        ))}
      </fieldset>

      <div className="cf-field">
        <label htmlFor="cf-name">Your name, as your signature</label>
        <p className="cf-hint" id="cf-name-hint">Your legal name is best. Only the WaveWarz team sees it.</p>
        <input id="cf-name" type="text" autoComplete="name" maxLength={MAX_NAME} value={name} onChange={e => setName(e.target.value)} {...{ 'aria-describedby': 'cf-name-hint', ...aria('name') }} />
        {err('name')}
      </div>

      <div className="cf-hp" aria-hidden="true">
        <label>Leave this empty<input type="text" tabIndex={-1} autoComplete="off" value={website} onChange={e => setWebsite(e.target.value)} /></label>
      </div>

      <div className="cf-send">
        <button type="submit" className="ww-btn solid" disabled={!open || busy}>{busy ? 'Saving' : 'Sign the form'}</button>
        <p className="cf-err" role="alert">{error}</p>
        {!open && <p className="cf-hint">Signing is switched off while this is a draft.</p>}
      </div>
      <p className="cf-hint">We save your answers, the time, this exact text and a scrambled form of your internet address to stop spam. Only the WaveWarz team can read them.</p>
    </form>
  )
}

function Finish({ done, doneRef, copy }: { done: Done; doneRef: React.RefObject<HTMLHeadingElement | null>; copy: string }) {
  const [copied, setCopied] = useState(false)
  const post = confirmPostText(done.code)

  function save() {
    const url = URL.createObjectURL(new Blob([copy], { type: 'text/plain;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `wavewarz-consent-${done.handle}.txt`
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <section className="cf-form" aria-labelledby="cf-done">
      <h2 id="cf-done" tabIndex={-1} ref={doneRef}>One last step</h2>
      <p>Your form is saved. Now show us it was really you: post this code from @{done.handle}. Your signature counts once we see it.</p>
      <p className="cf-code">{done.code}</p>
      <div className="cf-send">
        <a className="ww-btn solid" href={`https://x.com/intent/post?text=${encodeURIComponent(post)}`} target="_blank" rel="noopener noreferrer">Post it on X</a>
        <button type="button" className="ww-btn ghost" onClick={() => navigator.clipboard.writeText(post).then(() => setCopied(true), () => setCopied(false))}>
          <span aria-live="polite">{copied ? 'Copied' : 'Copy the post'}</span>
        </button>
      </div>
      <p className="cf-hint">Want to keep it private? Send the code to @WaveWarZ in a direct message from @{done.handle} instead. The post shows only the code, not your choices or your name.</p>
      <div className="cf-send"><button type="button" className="ww-btn ghost" onClick={save}>Save my copy</button></div>
    </section>
  )
}
