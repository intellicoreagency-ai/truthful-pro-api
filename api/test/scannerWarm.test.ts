import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { scanBytes, wakeScanner } from '../src/scanner'
import { probeFor } from '../src/scannerReadiness'
import { app } from '../src/index'
import type { Env } from '../src/types'

const base = { ENVIRONMENT: 'staging', SCANNER_MODE: 'clamav-http', SCANNER_TOKEN: 'synthetic-token' } as unknown as Env

describe('scanner wake-up (start transaction)', () => {
  it('posts an empty authenticated /warm to the scanner service and nothing else', async () => {
    const seen: { url: string; auth: string | null; body: string }[] = []
    const env = {
      ...base,
      SCANNER_SERVICE: {
        fetch: async (req: Request) => {
          seen.push({ url: req.url, auth: req.headers.get('authorization'), body: await req.text() })
          return Response.json({ ok: true }, { status: 202 })
        },
      },
    } as unknown as Env
    await expect(wakeScanner(env)).resolves.toBe(true)
    expect(seen).toEqual([{ url: 'https://scanner.internal/warm', auth: 'Bearer synthetic-token', body: '' }])
  })

  it('does nothing (and sends nothing) when no real scanner is configured', async () => {
    await expect(wakeScanner({ ENVIRONMENT: 'staging' } as unknown as Env)).resolves.toBe(false)
    await expect(wakeScanner({ ...base, SCANNER_MODE: 'fake-test' } as unknown as Env)).resolves.toBe(false)
  })

  it('a scanner outage is swallowed: wake-up failure must not break starting a transaction', async () => {
    const env = { ...base, SCANNER_SERVICE: { fetch: async () => { throw new Error('down') } } } as unknown as Env
    await expect(wakeScanner(env)).resolves.toBe(false)
  })

  it('the API endpoint requires sign-in (no anonymous wake-ups)', async () => {
    const res = await app.fetch(new Request('https://api.test/v1/files/warm', { method: 'POST' }), base)
    expect(res.status).toBe(401)
  })
})

describe('readiness probe per request kind', () => {
  it('/inspect waits only for the bridge process, never for ClamAV', () => {
    expect(probeFor('/inspect')).toBe('/health')
  })
  it('/scan still waits for ClamAV itself', () => {
    expect(probeFor('/scan')).toBe('/ready')
  })
  it('/warm waits for nothing', () => {
    expect(probeFor('/warm')).toBeNull()
  })
})

describe('EICAR fail-closed gate', () => {
  const EICAR = 'X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*'
  // ClamAV only guarantees EICAR detection at offset 0 in a <=128-byte file,
  // so the string embedded in a PDF wrapper scans "clean" (seen on staging).
  // The API must refuse it anywhere, without asking the scanner at all.
  it('refuses EICAR embedded in a PDF wrapper even if the scanner would say clean', async () => {
    let asked = false
    const env = {
      ...base,
      SCANNER_SERVICE: {
        fetch: async () => { asked = true; return Response.json({ status: 'clean' }) },
      },
    } as unknown as Env
    const pdf = new TextEncoder().encode(`%PDF-1.4\n1 0 obj<</Length 68>>stream\n${EICAR}\nendstream endobj\n%%EOF`)
    await expect(scanBytes(env, pdf)).resolves.toEqual({ status: 'infected', engine: 'eicar-signature' })
    expect(asked).toBe(false)
  })

  it('refuses EICAR even when no scanner is configured', async () => {
    const env = { ENVIRONMENT: 'staging' } as unknown as Env
    await expect(scanBytes(env, new TextEncoder().encode(EICAR)))
      .resolves.toEqual({ status: 'infected', engine: 'eicar-signature' })
  })

  it('scanner readiness requires clamd to actually detect canonical EICAR', () => {
    const bridge = readFileSync('../scanner-service/server.mjs', 'utf8') // tests run from api/
    expect(bridge).toContain("scanWithClamd(EICAR)) === 'infected'")
    expect(bridge).toContain('readyOk = await clamdReady()')
  })
})

describe('scanner image signatures', () => {
  it('refreshes signatures at image build and keeps the 7-day fail-closed limit', () => {
    // The container has no internet at runtime and replaces the official
    // entrypoint, so freshclam must run while the image is built. Without it
    // clamd exits on the stale bundled database and scans stay pending.
    const dockerfile = readFileSync('../scanner-service/Dockerfile.cloudflare', 'utf8') // tests run from api/
    const clamdConf = readFileSync('../scanner-service/clamd.cloudflare.conf', 'utf8')
    expect(dockerfile).toContain('freshclam --foreground --stdout')
    expect(clamdConf).toContain('FailIfCvdOlderThan 7')
  })
})
