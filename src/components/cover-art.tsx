'use client'

// Album art that moves on to the next Audius server when one fails, and only then shows the fallback.
// The ref check catches an image that already failed before React attached onError.
import { useState, type ReactNode } from 'react'
import { artSources } from '@/lib/artwork'

export function CoverArt({ src, alt, className, fallback, lazy = true }: {
  src: string | null | undefined; alt: string; className?: string; fallback: ReactNode; lazy?: boolean
}) {
  const sources = artSources(src)
  const [failed, setFailed] = useState<{ src: typeof src; n: number }>({ src, n: 0 })
  const n = failed.src === src ? failed.n : 0
  if (n >= sources.length) return <>{fallback}</>
  const next = () => setFailed({ src, n: n + 1 })
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img key={sources[n]} src={sources[n]} alt={alt} className={className} loading={lazy ? 'lazy' : undefined} onError={next}
      ref={el => { if (el?.complete && el.naturalWidth === 0 && el.currentSrc) next() }} />
  )
}
