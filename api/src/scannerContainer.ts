import { DurableObject } from 'cloudflare:workers'
import { SerialQueue } from './serialQueue'

interface ScannerEnv {
  SCANNER_CONTAINER: DurableObjectNamespace<ScannerContainer>
  SCANNER_TOKEN: string
}

const json = (status: number, error: string) => Response.json({ error }, {
  status, headers: { 'cache-control': 'no-store' },
})
const PORT = 8080
// Document checks come in bursts (check, then upload of the same file). A 60s idle meant a cold start
// (up to 25s ready-wait) on most bursts, so keep the container warm a little longer between them.
const IDLE_MS = 5 * 60_000
const MAX_WAITING = 16 // beyond this, keep today's backpressure: 429 scanner_busy

export class ScannerContainer extends DurableObject<ScannerEnv> {
  private starting?: Promise<void>
  private queue = new SerialQueue(MAX_WAITING)
  private warm = false // container already answered /ready; don't re-probe (a full clamd scan) before every request

  constructor(ctx: DurableObjectState, env: ScannerEnv) {
    super(ctx, env)
    const container = ctx.container
    if (container?.running) ctx.blockConcurrencyWhile(() => container.setInactivityTimeout(IDLE_MS))
  }

  private async ready(container: Container) {
    if (!container.running) {
      container.start({
        image: container.images.base,
        instance: 'standard-1',
        enableInternet: false,
        env: { SCANNER_TOKEN: this.env.SCANNER_TOKEN },
      })
    }
    await container.setInactivityTimeout(IDLE_MS)
    const port = container.getTcpPort(PORT)
    const deadline = Date.now() + 25_000
    while (Date.now() < deadline) {
      try {
        const response = await port.fetch('http://scanner/ready', { signal: AbortSignal.timeout(1000) })
        await response.body?.cancel()
        if (response.ok) return
      } catch { /* wait for the scanner to accept requests */ }
      await scheduler.wait(250)
    }
    throw new Error('Scanner was not ready')
  }

  async fetch(request: Request) {
    const container = this.ctx.container
    if (!container) return json(503, 'scanner_unavailable')
    // Queue instead of rejecting: this one Durable Object fronts every scan/inspect, and a 429 here
    // turned into scan_status='pending' / match 'review' (customer told to wait for staff) even though
    // the scanner was healthy, just busy for a second with another document.
    const run = async () => {
      try {
        if (!this.warm || !container.running) {
          this.starting ??= this.ready(container).finally(() => { this.starting = undefined })
          await this.starting
          this.warm = true
        } else {
          await container.setInactivityTimeout(IDLE_MS)
        }
        const target = new URL(new URL(request.url).pathname, 'http://scanner')
        return await container.getTcpPort(PORT).fetch(new Request(target, request), { signal: AbortSignal.timeout(50_000) })
      } catch {
        this.warm = false // next request re-probes / restarts instead of trusting a stale warm flag
        return json(503, 'scanner_unavailable')
      }
    }
    return (await this.queue.run(run)) ?? json(429, 'scanner_busy')
  }
}

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname
    if (request.method !== 'POST' || (path !== '/scan' && path !== '/inspect')) return json(404, 'not_found')
    if (!env.SCANNER_TOKEN) return json(503, 'scanner_unavailable')
    const encoder = new TextEncoder()
    const expected = encoder.encode('Bearer ' + env.SCANNER_TOKEN)
    const supplied = encoder.encode(request.headers.get('authorization') ?? '')
    if (supplied.byteLength !== expected.byteLength ||
        !crypto.subtle.timingSafeEqual(supplied, expected)) {
      return json(401, 'unauthorized')
    }
    return env.SCANNER_CONTAINER.getByName('staging').fetch(request)
  },
} satisfies ExportedHandler<ScannerEnv>
