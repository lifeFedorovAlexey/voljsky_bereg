import { inspectDay, inspectLive } from '@/modules/booking/view/live'
import { partner } from '@/modules/booking/view/partner'
import { InvalidChoice } from '@/modules/booking/view/availability'
export const dynamic = 'force-dynamic'

// Nginx replaces X-Real-IP. Per-process limits also bound the total upstream work.
let until = 0,
  requests = 0
const counts = new Map<string, number>()
function allow(headers: Headers) {
  const now = Date.now()
  if (now >= until) {
    until = now + 60000
    requests = 0
    counts.clear()
  }
  if (requests >= 60) return false
  const ip = headers.get('x-real-ip') || 'local'
  const n = (counts.get(ip) ?? 0) + 1
  if (n > 18) return false
  counts.set(ip, n)
  requests++
  return true
}
export async function GET(request: Request) {
  const respond = (status: number, body: unknown = {}) =>
    Response.json(body, {
      status,
      headers: { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow' },
    })
  try {
    if (
      request.headers.get('sec-fetch-site') &&
      !['none', 'same-origin'].includes(request.headers.get('sec-fetch-site')!)
    )
      return respond(403)
    if (!allow(request.headers)) return respond(429)
    if (!process.env.YCLIENTS_PARTNER_TOKEN) return respond(503)
    const q = new URL(request.url).searchParams
    const inspect = q.get('kind') === 'all' ? inspectDay : inspectLive
    return respond(200, await inspect(partner, q))
  } catch (e) {
    return respond(e instanceof InvalidChoice ? 400 : 502)
  }
}
