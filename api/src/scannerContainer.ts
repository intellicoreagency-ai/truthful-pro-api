import { DurableObject } from 'cloudflare:workers'

interface ScannerEnv {
  SCANNER_CONTAINER: DurableObjectNamespace<ScannerContainer>
  SCANNER_TOKEN: string
}

const json = (status: number, error: string) => Response.json({ error }, {
  status, headers: { 'cache-control': 'no-store' },
})
const PORT = 8080
const IDLE_MS = 60_000

export class ScannerContainer extends DurableObject<ScannerEnv> {
  private starting?: Promise<void>
  private busy = false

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
    if (this.busy) return json(429, 'scanner_busy')
    this.busy = true
    try {
      this.starting ??= this.ready(container).finally(() => { this.starting = undefined })
      await this.starting
      const target = new URL(new URL(request.url).pathname, 'http://scanner')
      return await container.getTcpPort(PORT).fetch(new Request(target, request))
    } catch {
      return json(503, 'scanner_unavailable')
    } finally { this.busy = false }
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
