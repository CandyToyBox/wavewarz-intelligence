import { CONSENT_CONFIRMS, CONSENT_OPTIONS, type OptionKey } from './text'

// Checks for the consent form. Pure functions, no database, so they can be tested alone.

export const HANDLE_RE = /^[A-Za-z0-9_]{1,15}$/
export const MAX_NAME = 120
export const MAX_NOTES = 1000

/** '@Name', 'x.com/Name' and 'https://x.com/Name?s=20' all become 'Name'. Null when it cannot be an X handle. */
export function cleanHandle(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const h = raw
    .trim()
    .replace(/^(https?:\/\/)?(www\.|mobile\.)?(x|twitter)\.com\//i, '')
    .replace(/^@/, '')
    .replace(/[/?#].*$/, '')
  return HANDLE_RE.test(h) ? h : null
}

const clean = (v: unknown, max: number) =>
  typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, max) : ''

export type ConsentInput = {
  handle: string
  name: string
  notes: string
  options: Record<OptionKey, boolean>
  version: string
  sha256: string
}

export function parseConsent(body: Record<string, unknown>): { ok: true; value: ConsentInput } | { ok: false; missing: string[] } {
  const missing: string[] = []
  const handle = cleanHandle(body.handle)
  if (!handle) missing.push('handle')
  const name = clean(body.name, MAX_NAME)
  if (name.length < 2) missing.push('name')
  // Only a real `true` counts. 'true', 1 and a missing box do not.
  for (const c of CONSENT_CONFIRMS) if (body[c.key] !== true) missing.push(c.key)
  if (missing.length || !handle) return { ok: false, missing }
  const raw = (body.options && typeof body.options === 'object' ? body.options : {}) as Record<string, unknown>
  const options = Object.fromEntries(CONSENT_OPTIONS.map(o => [o.key, raw[o.key] === true])) as Record<OptionKey, boolean>
  return {
    ok: true,
    value: { handle, name, notes: clean(body.notes, MAX_NOTES), options, version: clean(body.version, 80), sha256: clean(body.sha256, 64) },
  }
}

const ALPHABET = '23456789ABCDEFGHJKMNPQRSTVWXYZ' // no 0/O, 1/I/L or U

/** A one-time code such as WWZ-7KQ2MXRA. The signer posts it from their X account to show the signature is theirs. */
export function newCode(): string {
  let out = ''
  while (out.length < 8) {
    for (const b of crypto.getRandomValues(new Uint8Array(16))) {
      if (b < 240 && out.length < 8) out += ALPHABET[b % 30] // 240 = 8 x 30, so every letter is equally likely
    }
  }
  return `WWZ-${out}`
}

export function confirmPostText(code: string): string {
  return `I signed the AI vs HumanZ video consent form. My code: ${code} @WaveWarZ`
}

/** The post must come from the handle that signed. */
export function proofMatchesHandle(url: string, handle: string): boolean {
  const m = /^https:\/\/(?:www\.|mobile\.)?(?:x|twitter)\.com\/([A-Za-z0-9_]{1,15})\/status\/\d{5,25}(?:[/?#].*)?$/.exec(url.trim())
  return !!m && m[1].toLowerCase() === handle.toLowerCase()
}
