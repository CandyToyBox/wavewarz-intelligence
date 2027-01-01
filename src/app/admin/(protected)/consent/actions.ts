'use server'

import { cookies } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { ADMIN_COOKIE, verifyAdminSessionToken } from '@/lib/admin-session'
import { createAdminClient } from '@/lib/supabase/admin'
import { proofMatchesHandle } from '@/lib/consent/logic'

// A server action can be called directly once its id is known, so it checks the admin sign-in itself.
async function requireAdmin() {
  const store = await cookies()
  if (!(await verifyAdminSessionToken(store.get(ADMIN_COOKIE)?.value))) throw new Error('Unauthorized')
}

export type ActionState = { error?: string }

export async function setConsentStatus(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin()
  const id = String(form.get('id') ?? '')
  const to = String(form.get('to') ?? '')
  if (!/^[0-9a-f-]{36}$/i.test(id)) return { error: 'Unknown signature.' }
  const supabase = await createAdminClient()
  const { data: row, error: readError } = await supabase
    .from('media_consent_signatures').select('handle,status').eq('id', id).maybeSingle()
  if (readError || !row) return { error: 'That signature did not load.' }

  const status_at = new Date().toISOString()
  let change: Record<string, string | null>
  let from: string
  if (to === 'x_post') {
    const url = String(form.get('proof') ?? '').trim()
    if (!proofMatchesHandle(url, row.handle)) return { error: `Paste the link to the post from @${row.handle}.` }
    change = { status: 'confirmed', proof_method: 'x_post', proof_url: url, status_at }
    from = 'pending'
  } else if (to === 'x_dm') {
    change = { status: 'confirmed', proof_method: 'x_dm', proof_url: null, status_at }
    from = 'pending'
  } else if (to === 'rejected') {
    change = { status: 'rejected', status_at }
    from = 'pending'
  } else if (to === 'withdrawn') {
    // Keeps the proof: the record shows it was given and then taken back.
    change = { status: 'withdrawn', status_at }
    from = 'confirmed'
  } else return { error: 'Unknown action.' }

  const { data: changed, error } = await supabase
    .from('media_consent_signatures').update(change).eq('id', id).eq('status', from).select('id')
  if (error) return { error: 'That did not save. Try again.' }
  if (!changed?.length) return { error: 'This one was already changed. Reload the page.' }
  revalidatePath('/admin/consent')
  return {}
}
