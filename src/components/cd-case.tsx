'use client'

// Song cover as the shared platinum CD case (see cd.tsx). Kept under this name for the places that already use it:
// no disc and no Wave ID here, because these sit in tight rows (rank lists, claim cards, the artist's song list).
import { Cd } from '@/components/cd'

export function CdCase({ src, size, className = '' }: { src?: string | null; size?: number; className?: string }) {
  return <Cd art={src} size="sm" cdw={size ? `${size}px` : '100%'} orb={false} disc={false} className={className} />
}
