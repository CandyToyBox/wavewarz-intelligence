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

// Titles as they are on YouTube. Art: /public/jan10/epNN.webp
export const EPISODES = [
  'The Saga Has Begun',
  'Not Cut and Dry',
  'The Main Event',
  'Let the Epic Story Begin',
  'So It BeginZ',
  'The Soul Test',
  'The Battle of the Storytellerz',
  'Who Wrote That?',
  'How Do You Diss an AI?',
  'The Draft',
  'Who Gets to Decide?',
  'Pick a Side',
  'Backup',
  "Who's the Judge?",
  'One Song Left',
  'Seven Down',
  "Everybody's Cooking",
  'Diss Tracks & New Challengers',
].map((title, i) => ({ n: i + 1, title, art: `/jan10/ep${String(i + 1).padStart(2, '0')}.webp` }))

// "How To Trade Music on WaveWarz": already public on the WaveWarZ channel, and vertical. Shows the old UI, so it
// is a stand-in until the new-UI video is recorded.
const HOWTO_NOW = { id: '58QB6Wa3yt8', vertical: true, poster: '/jan10/howto.webp' }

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
    howtoPoster: newHowto ? `https://i.ytimg.com/vi/${newHowto}/hqdefault.jpg` : HOWTO_NOW.poster,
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

export const JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'MusicEvent',
  name: 'AI vs HumanZ: The Music Battle',
  description: 'Two teams of musicians, 5 rounds, song vs song.',
  startDate: '2027-01-10T19:00:00-05:00',
  endDate: '2027-01-10T22:00:00-05:00',
  eventStatus: 'https://schema.org/EventScheduled',
  eventAttendanceMode: 'https://schema.org/OnlineEventAttendanceMode',
  location: { '@type': 'VirtualLocation', url: SPACE_URL },
  image: 'https://wavewarz.info/jan10/share.jpg',
  url: PAGE_URL,
  performer: [{ '@type': 'MusicGroup', name: 'Team HumanZ' }, { '@type': 'MusicGroup', name: 'Team AI' }],
  organizer: { '@id': 'https://wavewarz.info/#org' },
}
