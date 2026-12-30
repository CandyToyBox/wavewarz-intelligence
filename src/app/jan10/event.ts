// Everything the January 10 event page needs to know, in one place.
// Unlisted YouTube ids never go in this file: anyone reading the code could open them. They are set as private
// settings on the host (names below) when Candy says they can be public.
//
//   JAN10_PAGE_LIVE    "1" opens the page on wavewarz.info. Until then the live site answers "not found".
//   JAN10_YOUTUBE_ID   the live stream (it becomes the replay on the same link)
//   JAN10_PLAYLIST_ID  the video series
//   JAN10_HOWTO_ID     replaces the how-to video below (set it when the new-UI video is ready)
//   JAN10_HOWTO_VERTICAL  "1" if that new video is vertical
//   JAN10_VIEW         before | live | after, only to override the clock
export const START = '2027-01-11T00:00:00Z' // Sunday, January 10, 2027, 7:00 PM EST
const AUTO_AFTER = '2027-01-11T07:00:00Z'   // 2 AM EST. Set JAN10_VIEW if the show runs longer.

export const PAGE_URL = 'https://wavewarz.info/jan10'
export const SPACE_URL = 'https://x.com/WaveWarZ/status/2137578786409635985'
export const KICK_URL = 'https://kick.com/wavewarz'
export const X_URL = 'https://x.com/WaveWarZ'
export const TITLE = 'AI vs HumanZ: The Music Battle'
export const SHARE_TEXT = 'AI vs HumanZ, the music battle. Live Sunday, January 10 at 7 PM EST on WaveWarZ.'

// Typed in by hand after the show, never worked out by this page.
export const RESULT: string | null = null

// Turn on once tips are live and tested on the battle page.
export const TIPS_READY = false

export const EPISODES = [
  { n: 4, title: 'Let the Epic Story Begin', art: '/jan10/ep04.jpg' },
  { n: 5, title: 'So It BeginZ', art: '/jan10/ep05.jpg' },
]

// "How To Trade Music on WaveWarz": already public on the WaveWarZ channel, and vertical. Shows the old UI, so it
// is a stand-in until the new-UI video is recorded.
const HOWTO_NOW = { id: '58QB6Wa3yt8', vertical: true }

export type View = 'before' | 'live' | 'after'
const isView = (v: unknown): v is View => v === 'before' || v === 'live' || v === 'after'

export function currentView(asked?: string): View {
  // ?view= is for checking the page before launch. The real site ignores it.
  if (process.env.VERCEL_ENV !== 'production' && isView(asked)) return asked
  if (isView(process.env.JAN10_VIEW)) return process.env.JAN10_VIEW
  const now = Date.now()
  return now < Date.parse(START) ? 'before' : now < Date.parse(AUTO_AFTER) ? 'live' : 'after'
}

const id = (v?: string) => (v && /^[\w-]{6,64}$/.test(v) ? v : null)
export const videoIds = () => {
  const newHowto = id(process.env.JAN10_HOWTO_ID)
  return {
    stream: id(process.env.JAN10_YOUTUBE_ID),
    playlist: id(process.env.JAN10_PLAYLIST_ID),
    howto: newHowto ?? HOWTO_NOW.id,
    howtoVertical: newHowto ? process.env.JAN10_HOWTO_VERTICAL === '1' : HOWTO_NOW.vertical,
  }
}

export const GOOGLE_CALENDAR = 'https://calendar.google.com/calendar/render?' + new URLSearchParams({
  action: 'TEMPLATE',
  text: 'AI vs HumanZ: The Music Battle (WaveWarZ)',
  dates: '20270111T000000Z/20270111T030000Z',
  details: `Live on WaveWarZ. Join the X Space: ${SPACE_URL}\nEvent page: ${PAGE_URL}`,
  location: SPACE_URL,
}).toString()
