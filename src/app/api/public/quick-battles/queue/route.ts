import { NextResponse } from 'next/server'
import { fetchWavewarzCom, publicCors, shapeQueue, visitorLimit } from '@/lib/public-api/wavewarz-com'

/**
 * Pending Quick Battle queue (read-only).
 *
 * GET https://wavewarz.info/api/public/quick-battles/queue
 *
 * The queue lives on wavewarz.com; this route reads it there and passes on only the
 * public song fields. No wallet, signature, payment amount or user id is returned.
 * Cached for 15 seconds at the edge; 60 requests a minute per visitor.
 */
export const dynamic = 'force-dynamic'

export async function OPTIONS() { return new NextResponse(null, { status: 204, headers: publicCors(15) }) }

export async function GET(req: Request) {
  const limited = visitorLimit(req)
  if (limited) return limited
  try {
    const r = await fetchWavewarzCom('/api/quick-battles')
    if (!r.ok || !r.json) return NextResponse.json({ error: 'upstream_unavailable' }, { status: 502, headers: { ...publicCors(0), 'Cache-Control': 'no-store' } })
    return NextResponse.json(shapeQueue(r.json), { headers: publicCors(15) })
  } catch {
    return NextResponse.json({ error: 'upstream_unavailable' }, { status: 502, headers: { ...publicCors(0), 'Cache-Control': 'no-store' } })
  }
}
