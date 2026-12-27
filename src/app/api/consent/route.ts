import { NextResponse } from 'next/server'
import { createHash } from 'crypto'
import { createAdminClient } from '@/lib/supabase/admin'
import { CONSENT_VERSION, consentIsOpen, consentPlainText } from '@/lib/consent/text'
import { newCode, parseConsent } from '@/lib/consent/logic'

/**
 * Saves one consent signature. Write-only: nothing can be read back through this route, and the
 * answer is the same whether or not that handle signed before, so it cannot be used to find out who has.
 * A saved signature is 'pending' until an admin matches its code to the X account (/admin/consent).
 */

export const dynamic = 'force-dynamic'

// Generous on purpose: several people may sign from one house or one event.
const MAX_PER_HOUR = 10

function reply(body: Record<string, unknown>, status: number) {
  return NextResponse.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } })
}

export async function POST(req: Request) {
  if (!consentIsOpen()) return reply({ ok: false, error: 'closed' }, 503)

  // Same-site only. Browsers always send Origin on a cross-site POST.
  const origin = req.headers.get('origin')
  if (origin) {
    let host = ''
    try { host = new URL(origin).host } catch { /* leave empty: refused below */ }
    if (host !== req.headers.get('host')) return reply({ ok: false, error: 'bad_origin' }, 403)
  }

  let body: Record<string, unknown>
  try {
    const text = await req.text()
    if (text.length > 10_000) return reply({ ok: false, error: 'too_large' }, 413)
    body = JSON.parse(text)
  } catch {
    return reply({ ok: false, error: 'bad_json' }, 400)
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return reply({ ok: false, error: 'bad_json' }, 400)

  // Honeypot: real people never see or fill this field.
  if (typeof body.website === 'string' && body.website.trim()) return reply({ ok: false, error: 'server_error' }, 500)

  const parsed = parseConsent(body)
  if (!parsed.ok) return reply({ ok: false, error: 'missing_fields', fields: parsed.missing }, 400)
  const v = parsed.value

  // The person must have been looking at the text that is current now.
  const consentText = consentPlainText()
  const sha256 = createHash('sha256').update(consentText, 'utf8').digest('hex')
  if (v.version !== CONSENT_VERSION || v.sha256 !== sha256) return reply({ ok: false, error: 'text_changed' }, 409)

  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown'
  const ipHash = createHash('sha256').update(`${ip}|${process.env.ADMIN_SECRET || ''}`).digest('hex').slice(0, 32)

  try {
    const supabase = await createAdminClient()
    const since = new Date(Date.now() - 3600_000).toISOString()
    const { count, error: countError } = await supabase
      .from('media_consent_signatures')
      .select('id', { count: 'exact', head: true })
      .eq('ip_hash', ipHash)
      .gte('created_at', since)
    if (countError) throw countError
    if ((count ?? 0) >= MAX_PER_HOUR) return reply({ ok: false, error: 'rate_limited' }, 429)

    const code = newCode()
    const { error } = await supabase.from('media_consent_signatures').insert({
      handle: v.handle,
      signer_name: v.name,
      agreed: true,
      is_adult: true,
      is_authorized: true,
      allow_music: v.options.music,
      allow_ai_art: v.options.aiArt,
      allow_ads: v.options.ads,
      notes: v.notes || null,
      consent_version: CONSENT_VERSION,
      consent_text: consentText,
      consent_sha256: sha256,
      code,
      ip_hash: ipHash,
    })
    if (error) throw error
    return reply({ ok: true, code, handle: v.handle }, 200)
  } catch (err) {
    console.error('[consent] save failed', err)
    return reply({ ok: false, error: 'server_error' }, 500)
  }
}
