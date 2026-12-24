import { DurableObject } from 'cloudflare:workers'
import { SerialQueue } from './serialQueue'
import { probeFor } from './scannerReadiness'

interface ScannerEnv {
  SCANNER_CONTAINER: DurableObjectNamespace<ScannerContainer>
  SCANNER_TOKEN: string
}

const json = (status: number, error: string) => Response.json({ error }, {
  status, headers: { 'cache-control': 'no-store' },
})
const PORT = 8080
// Document checks come in bursts (check, then upload of the same file). A 60s idle meant a cold start
// (up to 45s ready-wait) on most bursts, so keep the container warm a little longer between them.
const IDLE_MS = 5 * 60_000
const MAX_WAITING = 16 // beyond this, keep today's backpressure: 429 scanner_busy

export class ScannerContainer extends DurableObject<ScannerEnv> {
  private starting?: Promise<void>
  private queue = new SerialQueue(MAX_WAITING)
  private warm = false // container already answered /ready (clamd up); don't re-probe before every scan
  private listening = false // bridge process answered /health; /inspect needs only this, never clamd

  constructor(ctx: DurableObjectState, env: ScannerEnv) {
    super(ctx, env)
    const container = ctx.container
    if (container?.running) ctx.blockConcurrencyWhile(() => container.setInactivityTimeout(IDLE_MS))
  }

  private start(container: Container) {
    if (!container.running) {
      this.warm = false; this.listening = false
      container.start({
        image: container.images.base,
        instance: 'standard-1',
        enableInternet: false,
        env: { SCANNER_TOKEN: this.env.SCANNER_TOKEN },
      })
    }
  }

  /** Wait only for what this request needs: /scan -> clamd (/ready), /inspect -> bridge up (/health). */
  private async ready(container: Container, probe: '/ready' | '/health') {
    this.start(container)
    await container.setInactivityTimeout(IDLE_MS)
    const port = container.getTcpPort(PORT)
    // 45s: a cold container (image start + bridge boot) can pass 25s, and giving up early
    // turned every first check after sleep into manual review. The API fetch budget covers this.
    const deadline = Date.now() + 45_000
    while (Date.now() < deadline) {
      try {
        const response = await port.fetch('http://scanner' + probe, { signal: AbortSignal.timeout(1000) })
        await response.body?.cancel()
        if (response.ok) { this.listening = true; if (probe === '/ready') this.warm = true; return }
      } catch { /* wait for the scanner to accept requests */ }
      await scheduler.wait(250)
    }
    throw new Error('Scanner was not ready')
  }

  /** Wake-up when a signed-in customer opens "start transaction": start the container now so the
   *  cold start overlaps filling the form, and exercise clamd in the background. Answers at once,
   *  carries no file and returns no scanner detail. Never queued behind a document check. */
  private async wake(container: Container) {
    this.start(container)
    await container.setInactivityTimeout(IDLE_MS)
    if (!this.warm) {
      this.ctx.waitUntil((async () => {
        try { await this.ready(container, '/ready') } catch { this.warm = false }
      })())
    }
    return Response.json({ ok: true }, { status: 202, headers: { 'cache-control': 'no-store' } })
  }

  async fetch(request: Request) {
    const container = this.ctx.container
    if (!container) return json(503, 'scanner_unavailable')
    const path = new URL(request.url).pathname
    if (path === '/warm') {
      try { return await this.wake(container) } catch { return json(503, 'scanner_unavailable') }
    }
    const probe = probeFor(path) ?? '/ready'
    // Queue instead of rejecting: this one Durable Object fronts every scan/inspect, and a 429 here
    // turned into scan_status='pending' / match 'review' (customer told to wait for staff) even though
    // the scanner was healthy, just busy for a second with another document.
    const run = async () => {
      try {
        const alreadyUp = container.running && (probe === '/ready' ? this.warm : this.listening)
        if (!alreadyUp) {
          // One shared start-up wait; a /scan queued behind an /inspect still gets its own clamd
          // probe afterwards because `warm` is only set by a /ready answer.
          this.starting ??= this.ready(container, probe).finally(() => { this.starting = undefined })
          await this.starting
          if (probe === '/ready' && !this.warm) await this.ready(container, '/ready')
        } else {
          await container.setInactivityTimeout(IDLE_MS)
        }
        const target = new URL(new URL(request.url).pathname, 'http://scanner')
        return await container.getTcpPort(PORT).fetch(new Request(target, request), { signal: AbortSignal.timeout(50_000) })
      } catch {
        this.warm = false; this.listening = false // next request re-probes / restarts instead of trusting stale flags
        return json(503, 'scanner_unavailable')
      }
    }
    return (await this.queue.run(run)) ?? json(429, 'scanner_busy')
  }
}

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname
    if (request.method !== 'POST' || (path !== '/scan' && path !== '/inspect' && path !== '/warm')) return json(404, 'not_found')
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
