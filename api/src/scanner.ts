import type { Env } from './types'

// File safety gate. The rule that matters: a file is usable only after an explicit "clean" verdict.
// No scanner configured => the verdict stays "pending", which is NOT clean.
export type ScanStatus = 'pending' | 'clean' | 'infected' | 'error'

export type ScannerMode = 'none' | 'fake-test' | 'clamav-http'
/** 'fake-test' exists only so tests can exercise the gate and is ignored in production.
 *  'clamav-http' is the real engine: a ClamAV daemon behind the small HTTPS service in /scanner-service (SCANNER_URL + SCANNER_TOKEN). */
export const scannerMode = (env: Env): ScannerMode => {
  if (env.SCANNER_MODE === 'clamav-http' && env.SCANNER_SERVICE && env.SCANNER_TOKEN) return 'clamav-http'
  if (env.SCANNER_MODE === 'clamav-http' && env.SCANNER_URL && env.SCANNER_TOKEN) {
    const ok = env.SCANNER_URL.startsWith('https://') || (env.ENVIRONMENT !== 'production' && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(env.SCANNER_URL))
    return ok ? 'clamav-http' : 'none'
  }
  return env.SCANNER_MODE === 'fake-test' && env.ENVIRONMENT !== 'production' ? 'fake-test' : 'none'
}

/** Live launch is refused until a real scanner is integrated: in production uploads are not accepted at all. */
export const uploadsBlocked = (env: Env): boolean => env.ENVIRONMENT === 'production' && scannerMode(env) !== 'clamav-http'

const EICAR = 'X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*'

/** A verdict other than an explicit "clean"/"infected" (timeout, outage, odd answer) stays "pending": never clean. */
export function scannerFetch(env: Env, path: '/scan' | '/inspect', bytes: Uint8Array, mime: string) {
  const service = env.SCANNER_SERVICE
  const url = service ? 'https://scanner.internal' + path
    : path === '/scan' ? env.SCANNER_URL!
    : env.INSPECT_URL ?? env.SCANNER_URL!.replace(/\/scan\/?$/, '/inspect')
  const init: RequestInit = {
    method: 'POST',
    headers: { authorization: `Bearer ${env.SCANNER_TOKEN}`, 'content-type': mime },
    body: bytes as BodyInit,
    signal: AbortSignal.timeout(service ? 55_000 : path === '/scan' ? 20_000 : 30_000),
  }
  return service ? service.fetch(new Request(url, init)) : fetch(url, init)
}

export async function scanBytes(env: Env, bytes: Uint8Array): Promise<{ status: ScanStatus; engine: string | null }> {
  const mode = scannerMode(env)
  if (mode === 'fake-test') {
    const text = new TextDecoder('latin1').decode(bytes)
    return { status: text.includes(EICAR) ? 'infected' : 'clean', engine: 'fake-test' }
  }
  if (mode === 'clamav-http') {
    try {
      const res = await scannerFetch(env, '/scan', bytes, 'application/octet-stream')
      if (res.ok) {
        const j = (await res.json()) as { status?: string }
        if (j.status === 'clean') return { status: 'clean', engine: 'clamav' }
        if (j.status === 'infected') return { status: 'infected', engine: 'clamav' }
      }
    } catch { /* timeout / network: fall through to pending */ }
  }
  return { status: 'pending', engine: null } // no result is not a clean result
}
