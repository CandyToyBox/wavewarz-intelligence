import Link from 'next/link'
import { createAdminClient } from '@/lib/supabase/admin'
import { consentIsOpen } from '@/lib/consent/text'
import { SignatureActions } from './signature-actions'

export const dynamic = 'force-dynamic'

type Sig = {
  id: string; created_at: string; handle: string; signer_name: string
  allow_music: boolean; allow_ai_art: boolean; allow_ads: boolean
  notes: string | null; consent_version: string; code: string
  status: 'pending' | 'confirmed' | 'rejected' | 'withdrawn'; proof_method: string | null; proof_url: string | null
}
type Person = { handle: string; name: string; team: 'HumanZ' | 'AI' | 'none'; prior: 'on_file' | 'needed' | 'unknown'; note: string | null }

const TONE = { pending: 'amber', confirmed: 'green', rejected: '', withdrawn: 'amber' } as const
const LABEL = { pending: 'Check the code', confirmed: 'Signed', rejected: 'Not them', withdrawn: 'Taken back' } as const

function when(iso: string) {
  return new Date(iso).toLocaleString('en-US', { timeZone: 'America/New_York', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) + ' ET'
}

/** Newest decision that counts: a confirmed or taken-back form first, then one waiting for a check. */
function standing(sigs: Sig[]): Sig | undefined {
  return sigs.find(s => s.status === 'confirmed' || s.status === 'withdrawn') ?? sigs.find(s => s.status === 'pending')
}

export default async function ConsentAdminPage() {
  const supabase = await createAdminClient()
  const [{ data: sigData, error: sigError }, { data: peopleData, error: peopleError }] = await Promise.all([
    supabase.from('media_consent_signatures')
      .select('id,created_at,handle,signer_name,allow_music,allow_ai_art,allow_ads,notes,consent_version,code,status,proof_method,proof_url')
      .order('created_at', { ascending: false }).limit(500),
    supabase.from('media_consent_people').select('handle,name,team,prior,note').order('name'),
  ])
  const sigs = (sigData ?? []) as Sig[]
  const people = (peopleData ?? []) as Person[]
  const error = sigError ?? peopleError

  const byHandle = new Map<string, Sig[]>()
  for (const s of sigs) byHandle.set(s.handle.toLowerCase(), [...(byHandle.get(s.handle.toLowerCase()) ?? []), s])
  const rows = people.map(p => ({ p, sig: standing(byHandle.get(p.handle) ?? []) }))
  const signed = rows.filter(r => r.sig?.status === 'confirmed').length
  const toCheck = sigs.filter(s => s.status === 'pending').length
  const missing = rows.filter(r => r.sig?.status !== 'confirmed' && (r.p.prior !== 'on_file' || r.sig?.status === 'withdrawn'))

  return (
    <div className="mx-auto max-w-5xl py-10">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">Video consent</h1>
          <p className="text-sm text-muted-foreground">
            {signed} signed on this form, {toCheck} waiting for a code check, {missing.length} still needed. The form is {consentIsOpen() ? 'open' : 'closed'}.
          </p>
        </div>
        <Link href="/admin" className="text-sm text-[#7ec1fb] hover:text-[#95fe7c]">Back to admin</Link>
      </div>

      {error && <p className="mb-6 rounded-lg border border-[#f2a74b]/40 bg-[#f2a74b]/10 p-4 text-sm text-[#f2a74b]">The list did not load: {error.message}</p>}

      <h2 className="mb-3 text-lg text-white">Signatures</h2>
      {!error && sigs.length === 0 && <p className="ww-op p-4 text-sm text-muted-foreground">No one has signed yet.</p>}
      <ul className="space-y-3">
        {sigs.map(s => (
          <li key={s.id} className="ww-op p-4">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <span className={`ww-tag ${TONE[s.status]}`}>{LABEL[s.status]}</span>
              <a className="text-white hover:text-[#95fe7c]" href={`https://x.com/${s.handle}`} target="_blank" rel="noopener noreferrer">@{s.handle}</a>
              <span className="min-w-0 break-words text-sm">{s.signer_name}</span>
              <time className="text-xs text-muted-foreground sm:ml-auto" dateTime={s.created_at}>{when(s.created_at)}</time>
            </div>
            <p className="mt-2 text-sm">
              Music: {s.allow_music ? 'yes' : 'no'} · AI artwork: {s.allow_ai_art ? 'yes' : 'no'} · Paid ads: {s.allow_ads ? 'yes' : 'no'}
            </p>
            {s.notes && <p className="mt-2 whitespace-pre-wrap break-words text-sm text-white">{s.notes}</p>}
            <p className="mt-2 font-mono text-xs text-muted-foreground">
              {s.code} · text {s.consent_version}
              {s.proof_method === 'x_dm' && ' · code sent by DM'}
              {s.proof_url && <> · <a className="text-[#7ec1fb] hover:underline" href={s.proof_url} target="_blank" rel="noopener noreferrer">proof post</a></>}
            </p>
            <SignatureActions id={s.id} handle={s.handle} code={s.code} status={s.status} />
          </li>
        ))}
      </ul>

      <h2 className="mb-3 mt-10 text-lg text-white">Everyone in the series</h2>
      <div className="ww-op overflow-x-auto p-0">
        <table className="w-full text-left text-sm">
          <thead className="text-xs text-muted-foreground"><tr><th className="p-3 font-medium">Name</th><th className="p-3 font-medium">Team</th><th className="p-3 font-medium">Status</th><th className="p-3 font-medium">Note</th></tr></thead>
          <tbody>
            {rows.map(({ p, sig }) => (
              <tr key={p.handle} className="border-t border-border align-top">
                <td className="p-3 text-white">{p.name}<span className="block text-xs text-muted-foreground">@{p.handle}</span></td>
                <td className="p-3">{p.team !== 'none' && <span className={`ww-tag ${p.team === 'AI' ? 'green' : 'blue'}`}>{p.team}</span>}</td>
                <td className="p-3">
                  {sig ? LABEL[sig.status] : p.prior === 'on_file' ? 'On file per Candy' : p.prior === 'unknown' ? 'Ask Candy' : 'Needed'}
                </td>
                <td className="p-3 text-muted-foreground">{p.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
