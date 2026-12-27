// The AI vs HumanZ video consent: every word a person agrees to lives in this file.
// DRAFT. Not legal advice. A lawyer should read it before it is used.
//
// Changing any word changes the SHA-256 stored with each signature, so a signature always
// points at the exact text that person saw. When you change the text, change CONSENT_VERSION too.
// The page and the save route both read from here; nothing is typed twice.

export const CONSENT_VERSION = '2026-12-27-draft-2'

/** Open decisions. While any of these is null the form cannot be switched on. */
export const DECISIONS = {
  /** Legal name of who is asking. Confirmed by Candy, Dec 27, 2026. */
  legalEntity: 'Wavez Labz LLC, doing business as WaveWarz' as string | null,
  /** How fast published videos are edited or taken down after a request, for example '14 days'. */
  removalTime: '14 days' as string | null,
  /** Where to ask for a change, for example an email address. */
  contact: 'team@wavewarz.com' as string | null,
}

/** True only when every decision is filled in, the version is not a draft, and the switch is on. */
export function consentIsOpen(): boolean {
  return (
    process.env.CONSENT_FORM_LIVE === '1' &&
    !CONSENT_VERSION.includes('draft') &&
    Object.values(DECISIONS).every(v => typeof v === 'string' && v.trim() !== '')
  )
}

const entity = DECISIONS.legalEntity ?? '[legal name to confirm: Wavez Labz LLC, doing business as WaveWarz]'
const removal = DECISIONS.removalTime ?? '[time frame to be decided]'
const contact = DECISIONS.contact ?? '[contact to confirm: @WaveWarZ on X]'

export type Section = { title: string; body?: string; list?: string[] }

export const CONSENT_SECTIONS: Section[] = [
  { title: 'Who is asking', body: `${entity}. We call it WaveWarz here. By signing, you give WaveWarz permission to use the things listed below, in the places listed below. It covers the whole series, from Episode 1 on.` },
  {
    title: 'What we would use',
    list: [
      'Your voice from recorded X Spaces and live shows',
      'Your name, X handle, profile picture and X posts',
      'Videos you shared publicly or sent to us',
      'Footage of you performing, with the music heard in it',
    ],
  },
  {
    title: 'Where it would appear',
    list: [
      'The AI vs HumanZ series on YouTube',
      'Short videos on social media',
      'wavewarz.info',
      'Posts and videos promoting the January 10, 2027 battle',
    ],
  },
  {
    title: 'How we edit',
    body: 'We may trim clips, join parts, add captions and bleep words. We will not make you say something you did not say, or change what you meant. DJ Wavy, our AI narrator, may read your public posts out loud in its own voice.',
  },
  { title: 'No voice cloning', body: 'We will not use AI to copy your voice. There is no option for it on this form.' },
  { title: 'No paid ads', body: 'This form does not cover paid ads. If we ever want to use you in one, we will ask you separately first.' },
  { title: 'What stays yours', body: 'You keep ownership of your music and your content. You can still use it anywhere you like.' },
  { title: 'Payment', body: 'There is no payment for this, and we are not promising any.' },
  {
    title: 'If you change your mind',
    body: `Ask us any time: ${contact}. Tell us what to change or remove. We will stop using it in new videos. For videos already published, we will edit or take down your part within ${removal}. Copies that other people saved or reposted may stay online.`,
  },
  {
    title: 'Your side',
    body: 'You own what you share with us, or you have the right to share it. If it has a cover, a sample, a rented beat or another person in it, tell us in the notes so we can check first.',
  },
]

export const CONSENT_OPTIONS = [
  { key: 'music', label: 'Music', text: 'Yes, play my songs and recordings in the videos, including as background music.' },
  { key: 'aiArt', label: 'AI artwork', text: 'Yes, make AI artwork or animation of me. This never includes my voice.' },
] as const
export type OptionKey = (typeof CONSENT_OPTIONS)[number]['key']

export const OPTIONS_INTRO = 'These are extra. Leave a box empty and the answer is no. You can still sign.'

export const CONSENT_CONFIRMS = [
  { key: 'agree', text: 'I read this and I agree to it.' },
  { key: 'adult', text: 'I am 18 or older.' },
  { key: 'authorized', text: 'This X account is mine, or I am allowed to sign for it.' },
] as const
export type ConfirmKey = (typeof CONSENT_CONFIRMS)[number]['key']

/** The full text as one plain string. This exact string is stored with every signature. */
export function consentPlainText(): string {
  const parts = CONSENT_SECTIONS.map(s =>
    [s.title.toUpperCase(), s.body, ...(s.list ?? []).map(l => `- ${l}`)].filter(Boolean).join('\n'),
  )
  return [
    `AI VS HUMANZ VIDEO CONSENT (version ${CONSENT_VERSION})`,
    ...parts,
    ['OPTIONAL CHOICES', OPTIONS_INTRO, ...CONSENT_OPTIONS.map(o => `- ${o.label}: ${o.text}`)].join('\n'),
    ['BY SIGNING', ...CONSENT_CONFIRMS.map(c => `- ${c.text}`)].join('\n'),
  ].join('\n\n')
}
