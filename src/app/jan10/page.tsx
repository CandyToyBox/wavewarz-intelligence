export const dynamic = 'force-dynamic'

import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import './jan10.css'
import { main } from '@/lib/site'
import { Countdown, Flyer, HowTo, Rail, ShareButtons, SpaceButton, StickyBar } from './parts'
import { currentView, videoIds, EPISODES, GOOGLE_CALENDAR, JSON_LD, KICK_URL, PAGE_URL, RESULT, SHARE_TEXT, SPACE_URL, START, TIPS_READY, TITLE, X_URL } from './event'

const isOpen = () => process.env.JAN10_PAGE_LIVE === '1'
const DESC = 'Two teams of musicians, 5 rounds, song vs song. Live Sunday, January 10, 2027 at 7 PM EST on X Spaces, X, YouTube and Kick.'
const IMG = { url: '/jan10/share.jpg', width: 1200, height: 630, alt: 'HumanZ vs AI. January 10, 7 PM EST. WaveWarZ.' }

export function generateMetadata(): Metadata {
  return {
    title: { absolute: `${TITLE} | January 10 | WaveWarZ` },
    description: DESC,
    alternates: { canonical: '/jan10' },
    robots: isOpen() ? undefined : { index: false, follow: false },
    openGraph: { title: TITLE, description: DESC, url: PAGE_URL, siteName: 'WaveWarZ', type: 'website', images: [IMG] },
    twitter: { card: 'summary_large_image', site: '@wavewarz', title: TITLE, description: DESC, images: [IMG] },
  }
}

const Embed = ({ src, title }: { src: string; title: string }) => (
  <iframe className="j10-embed" src={src} title={title} loading="lazy" allow="accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
)
const Out = ({ href, children, kind = '' }: { href: string; children: React.ReactNode; kind?: string }) => (
  <a className={`ww-cta ${kind}`} href={href} target="_blank" rel="noopener">{children}</a>
)

export default async function Jan10Page({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const production = process.env.VERCEL_ENV === 'production'
  if (production && !isOpen()) notFound()
  const preview = !production && !isOpen()
  const view = currentView((await searchParams).view)
  const ids = videoIds()
  const yt = (v: string) => `https://www.youtube-nocookie.com/embed/${v}`

  const steps = [
    { t: 'Join the X Space', d: 'Tap the Space link at 7 PM EST. That is where the show is hosted. You can also watch on X, YouTube or Kick.' },
    { t: 'Hear both songs', d: 'Each round is one song from Team HumanZ against one song from Team AI.' },
    { t: 'Vote in the poll', d: 'A poll goes up in the X Space for each round. Pick the song you liked more.' },
    TIPS_READY
      ? { t: 'Tip or trade, if you want to', d: 'Open the battle page to tip your team or trade the round. Watching and voting are free.' }
      : { t: 'Trade, if you want to', d: 'Open the battle page to trade the round. Watching and voting are free.' },
  ]

  const sides = (
    <section key="sides" className="j10-sec" aria-labelledby="j10-teams">
      <div className="j10-head">
        <h2 id="j10-teams">The two sides</h2>
        <p>5 rounds. Each team brings 5 songs.</p>
      </div>
      <div className="j10-teams">
        <div className="hu">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <div className="j10-crowd"><img src="/jan10/side-humanz.webp" alt="Musicians from the HumanZ side of the event flyer" width={1200} height={480} loading="lazy" /></div>
          <h3>Team HumanZ</h3><p>A human sings or raps the lead vocal.</p>
        </div>
        <div className="ai">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <div className="j10-crowd"><img src="/jan10/side-ai.webp" alt="Musicians from the AI side of the event flyer" width={1200} height={480} loading="lazy" /></div>
          <h3>Team AI</h3><p>An AI voice carries the lead vocal, made and directed by a musician.</p>
        </div>
      </div>
    </section>
  )

  const how = (
    <section key="how" className="j10-sec" aria-labelledby="j10-how">
      <h2 id="j10-how">{view === 'after' ? 'How it worked' : 'How to take part'}</h2>
      <div className={ids.howtoVertical ? 'j10-how is-vertical' : 'j10-how'}>
        <div>
          <ol>{steps.map(s => <li key={s.t}><div><h3>{s.t}</h3><p>{s.d}</p></div></li>)}</ol>
          <p className="j10-fine">Trading carries risk. You can lose what you put in. New to voting? <a href="/voter-guide">Read the voter guide</a>.</p>
        </div>
        <HowTo src={yt(ids.howto)} poster={ids.howtoPoster} vertical={ids.howtoVertical} />
      </div>
    </section>
  )

  const series = (
    <section key="series" className="j10-sec" aria-labelledby="j10-series">
      <div className="j10-head">
        <h2 id="j10-series">The road to January 10</h2>
        <p>How two teams, one draft and a lot of arguing led to this battle. {ids.playlist && view !== 'before' ? '' : view === 'before' ? 'Every episode unlocks January 10.' : 'Episodes are on the way.'}</p>
      </div>
      {ids.playlist && view !== 'before' ? (
        <>
          <Embed src={`https://www.youtube-nocookie.com/embed/videoseries?list=${ids.playlist}`} title="The full video series" />
          <div className="j10-ctas"><Out href={`https://www.youtube.com/playlist?list=${ids.playlist}`}>Open the full series</Out></div>
        </>
      ) : (
        <Rail label={`The series, ${EPISODES.length} episodes`}>
          {EPISODES.map(e => (
            <li key={e.n}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={e.art} alt="" width={640} height={360} loading="lazy" />
              <p><span>Episode {e.n}</span>{e.title}</p>
            </li>
          ))}
        </Rail>
      )}
    </section>
  )

  return (
    <div className="j10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }} />
      {preview && (
        <p className="j10-preview" role="note">
          <span className="ww-tag amber">Preview</span>
          Not public. See it as:
          {(['before', 'live', 'after'] as const).map(v => <a key={v} href={`?view=${v}`} aria-current={v === view ? 'page' : undefined}>{v}</a>)}
        </p>
      )}

      <section className="j10-hero">
        <div className="j10-screen">
          {view !== 'before' && ids.stream ? <Embed src={`${yt(ids.stream)}${view === 'live' ? '?autoplay=1&mute=1&playsinline=1' : ''}`} title={view === 'live' ? 'Live stream' : 'Replay'} /> : <Flyer />}
        </div>
        <div className="j10-side">
          <h1><span className="hu">HumanZ</span> <small>vs</small> <span className="ai">AI</span></h1>
          <div className="j10-when">
            {view === 'live' ? <span className="ww-tag green j10-live">Live now</span> : <span className="ww-tag">{view === 'after' ? 'The battle is done' : 'Main Event'}</span>}
            <time dateTime={START}>Sunday, January 10, 2027<br />7 PM EST</time>
          </div>
          {view === 'before' && <Countdown to={START} />}
          {view === 'after' && RESULT && <p className="j10-result">{RESULT}</p>}
          <div className="j10-ctas">
            {view === 'before' && <><SpaceButton to={START} href={SPACE_URL} live={false} />{ids.stream && <Out href={`https://www.youtube.com/watch?v=${ids.stream}`} kind="ghost">Remind me on YouTube</Out>}</>}
            {view === 'live' && <><SpaceButton to={START} href={SPACE_URL} live /><a className="ww-cta ghost" href={main('/')}>Go to the battle</a></>}
            {view === 'after' && <>{ids.stream && <Out href={`https://www.youtube.com/watch?v=${ids.stream}`}>Watch the replay</Out>}<Out href={SPACE_URL} kind={ids.stream ? 'ghost' : ''}>Open the X Space</Out></>}
          </div>
          {view === 'before' && <p className="j10-also">Add to calendar: <a href={GOOGLE_CALENDAR} target="_blank" rel="noopener">Google</a><a href="/jan10/ai-vs-humanz.ics" download>Apple or Outlook</a></p>}
          {view === 'live' && <p className="j10-also">Also streaming on: <a href={X_URL} target="_blank" rel="noopener">X</a><a href={KICK_URL} target="_blank" rel="noopener">Kick</a></p>}
        </div>
      </section>

      {view === 'before' ? [sides, how, series] : view === 'live' ? [how, sides, series] : [series, sides, how]}

      <section className="j10-sec" aria-labelledby="j10-share">
        <div className="j10-head">
          <h2 id="j10-share">Bring your people</h2>
          <p>One link for the reminder, the live show and the replay: <b>wavewarz.info/jan10</b></p>
        </div>
        <ShareButtons url={PAGE_URL} text={SHARE_TEXT} />
      </section>

      {view !== 'after' && <StickyBar when={view === 'live' ? 'Live now' : 'Jan 10, 7 PM EST'}><SpaceButton to={START} href={SPACE_URL} live={view === 'live'} /></StickyBar>}
    </div>
  )
}
