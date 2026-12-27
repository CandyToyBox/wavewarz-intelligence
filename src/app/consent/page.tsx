export const dynamic = 'force-dynamic'

import type { Metadata } from 'next'
import { createHash } from 'crypto'
import { notFound } from 'next/navigation'
import './consent.css'
import { PageHead } from '@/components/page-head'
import { CONSENT_SECTIONS, CONSENT_VERSION, consentIsOpen, consentPlainText } from '@/lib/consent/text'
import { ConsentForm } from './consent-form'

export const metadata: Metadata = {
  title: 'AI vs HumanZ video consent',
  description: 'Read and sign the consent form for the AI vs HumanZ video series.',
  alternates: { canonical: '/consent' },
  robots: { index: false, follow: false },
}

export default function ConsentPage() {
  const open = consentIsOpen()
  // The live site never shows an unfinished form. Previews and local runs do, marked as a draft.
  if (!open && process.env.VERCEL_ENV === 'production') notFound()

  const text = consentPlainText()
  const sha256 = createHash('sha256').update(text, 'utf8').digest('hex')

  return (
    <div className="cf">
      <PageHead kicker="AI vs HumanZ" lead="Video" accent="consent" desc="Read this, make your choices and sign. It takes about 2 minutes." />
      {!open && (
        <p className="cf-draft" role="note">
          <span className="ww-tag amber">Draft</span>
          Not legal advice, not final and not open for signing. Words in [brackets] are still being decided.
        </p>
      )}

      <article className="cf-text" aria-label="Consent text">
        {CONSENT_SECTIONS.map(s => (
          <section key={s.title}>
            <h2>{s.title}</h2>
            <div>
              {s.body && <p>{s.body}</p>}
              {s.list && <ul>{s.list.map(l => <li key={l}>{l}</li>)}</ul>}
            </div>
          </section>
        ))}
      </article>

      <ConsentForm open={open} version={CONSENT_VERSION} sha256={sha256} text={text} />
    </div>
  )
}
