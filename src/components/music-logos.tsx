// Small Audius and Spotify logos that open the music. Used wherever a song or artist used to say "on Audius".
// No 'use client': it only renders links, so server and client components can both use it.
import { spotifyForArtist, spotifyForSong } from '@/lib/spotify-links'

const SPOTIFY = 'M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z'

export function SpotifyLogo({ size = 18 }: { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="#1ed760" aria-hidden="true" focusable="false"><path d={SPOTIFY} /></svg>
}

export function AudiusLogo({ size = 18 }: { size?: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/ww/brand/audius-mark.png" alt="" width={size} height={size} />
}

function Logo({ href, label, children }: { href: string; label: string; children: React.ReactNode }) {
  return <a className="ww-ml" href={href} target="_blank" rel="noopener noreferrer" aria-label={label} title={label}>{children}</a>
}

/** Logos for one song. A song that is not matched on Spotify links to the artist's Spotify page, and the label says so. */
export function SongLogos({ title, musicLink }: { title: string; musicLink: string | null | undefined }) {
  const spotify = spotifyForSong(musicLink)
  const audius = musicLink && /audius\.co\//i.test(musicLink) ? musicLink : null
  if (!audius && !spotify) return null
  return (
    <span className="ww-mls">
      {audius && <Logo href={audius} label={`${title} on Audius`}><AudiusLogo /></Logo>}
      {spotify && <Logo href={spotify.url} label={spotify.exact ? `${title} on Spotify` : `The artist of ${title} on Spotify`}><SpotifyLogo /></Logo>}
    </span>
  )
}

/** Logos for an artist. */
export function ArtistLogos({ name, audius, profileId }: { name: string; audius: string | null | undefined; profileId?: string | null }) {
  const spotify = spotifyForArtist(audius, profileId)
  if (!audius && !spotify) return null
  return (
    <span className="ww-mls">
      {audius && <Logo href={`https://audius.co/${audius}`} label={`${name} on Audius`}><AudiusLogo /></Logo>}
      {spotify && <Logo href={spotify} label={`${name} on Spotify`}><SpotifyLogo /></Logo>}
    </span>
  )
}
