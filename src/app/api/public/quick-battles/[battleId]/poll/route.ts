import { NextResponse } from 'next/server'
import { fetchWavewarzCom, publicCors, shapePoll, visitorLimit } from '@/lib/public-api/wavewarz-com'

/**
 * Live poll for one Quick Battle (read-only).
 *
 * GET https://wavewarz.info/api/public/quick-battles/:battleId/poll
 *
 * Vote totals for sides A and B, whether the poll is locked, and the final result once
 * it is settled. This route cannot vote: voting stays on wavewarz.com and needs a signed
 * wallet message. No wallet or per-user vote is returned. Cached for 5 seconds at the edge; 60 requests a minute per visitor.
 */
export const dynamic = 'force-dynamic'

export async function OPTIONS() { return new NextResponse(null, { status: 204, headers: publicCors(5) }) }

export async function GET(req: Request, { params }: { params: Promise<{ battleId: string }> }) {
  const limited = visitorLimit(req)
  if (limited) return limited
  const { battleId } = await params
  if (!/^\d{1,12}$/.test(battleId)) return NextResponse.json({ error: 'battleId_invalid' }, { status: 400, headers: publicCors(60) })
  try {
    const r = await fetchWavewarzCom('/api/quick-battles/poll/' + battleId)
    if (r.status === 404 || r.status === 400) return NextResponse.json({ error: 'not_found' }, { status: 404, headers: publicCors(15) })
    if (!r.ok || !r.json) return NextResponse.json({ error: 'upstream_unavailable' }, { status: 502, headers: { ...publicCors(0), 'Cache-Control': 'no-store' } })
    return NextResponse.json(shapePoll(r.json), { headers: publicCors(5) })
  } catch {
    return NextResponse.json({ error: 'upstream_unavailable' }, { status: 502, headers: { ...publicCors(0), 'Cache-Control': 'no-store' } })
  }
}
