'use client'

// The shared WaveWarZ CD: a platinum jewel case, a platinum disc that peeks out of it, and Quan's Wave ID behind both.
// Same markup and CSS (src/app/ww-cd.css) as the redesigned wavewarz.com (window.WWCd in ww-cd.js). Size comes from one value, cdw.
// The equalizer (.wweq) is not used on wavewarz.info yet: this site shows no live playback. Add it where a song plays.
import type { CSSProperties } from 'react'
import { CoverArt } from '@/components/cover-art'

export type CdProps = {
  side?: 'a' | 'b'                // a = wave blue (left), b = action green (right)
  art?: string | null
  name?: string                   // first letter shows when there is no art
  alt?: string
  size?: 'sm'                     // small: no tag or play button
  cdw?: string                    // CSS length, e.g. '128px'
  orb?: boolean                   // Wave ID behind the case (default on)
  disc?: boolean                  // the disc beside the case (default on)
  orbSrc?: string | null          // a specific Wave ID image; otherwise the shared aqua / green one
  on?: boolean                    // a song is playing: the disc slides out and spins
  className?: string
}

export function Cd({ side = 'a', art, name = '', alt = '', size, cdw, orb = true, disc = true, orbSrc, on, className = '' }: CdProps) {
  const wid = orbSrc || `/ww/wave-id/wave-id-${side === 'a' ? 'aqua' : 'green'}.jpeg`
  return (
    <div className={`wwcd ${side}${size ? ' ' + size : ''}${on ? ' on' : ''} ${className}`.trim()} style={cdw ? ({ '--cdw': cdw } as CSSProperties) : undefined} aria-hidden={alt ? undefined : true}>
      {orb && (
        <span className="wwcd-orb" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={wid} alt="" loading="lazy" />
        </span>
      )}
      {disc && (
        <span className="wwcd-disc" aria-hidden="true">
          <b>
            <CoverArt src={art} alt="" fallback={null} />
          </b>
        </span>
      )}
      <div className="jc">
        <div className="jc-case">
          <div className="jc-spine" />
          <div className="jc-art">
            <CoverArt src={art} alt={alt} fallback={null} />
            <span className="mono" aria-hidden="true">{name ? name.trim().charAt(0).toUpperCase() : '\u266A'}</span>
          </div>
        </div>
        <div className="jc-wrap" aria-hidden="true"><div className="jc-crease" /><div className="jc-sheen" /></div>
      </div>
    </div>
  )
}
