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
export function scannerFetch(env: Env, path: '/scan' | '/inspect' | '/warm', bytes: Uint8Array, mime: string) {
  const service = env.SCANNER_SERVICE
  const url = service ? 'https://scanner.internal' + path
    : path === '/scan' ? env.SCANNER_URL!
    : path === '/inspect' && env.INSPECT_URL ? env.INSPECT_URL
    : env.SCANNER_URL!.replace(/\/scan\/?$/, path)
  const init: RequestInit = {
    method: 'POST',
    headers: { authorization: `Bearer ${env.SCANNER_TOKEN}`, 'content-type': mime },
    body: bytes as BodyInit,
    // Service path budget covers a cold container start (45s ready-wait in scannerContainer.ts)
    // plus the scan/inspect itself; the old 55s could abort a check that was about to answer.
    signal: AbortSignal.timeout(path === '/warm' ? 5_000 : service ? 100_000 : path === '/scan' ? 20_000 : 30_000),
  }
  return service ? service.fetch(new Request(url, init)) : fetch(url, init)
}

export async function scanBytes(env: Env, bytes: Uint8Array): Promise<{ status: ScanStatus; engine: string | null }> {
  // Fail closed on the EICAR test signature wherever it appears. ClamAV only
  // guarantees detection when the file *starts* with the 68-byte string and is
  // at most 128 bytes (the EICAR specification), so the same string embedded
  // in a PDF wrapper legitimately scans "clean" — verified on staging after
  // the scanner redeploy. No real customer document contains this string, so
  // rejecting it anywhere can only refuse a test/malicious file, never a
  // legitimate one, and it holds even if the scanner is down or unconfigured.
  if (new TextDecoder('latin1').decode(bytes).includes(EICAR)) {
    return { status: 'infected', engine: 'eicar-signature' }
  }
  const mode = scannerMode(env)
  if (mode === 'fake-test') {
    return { status: 'clean', engine: 'fake-test' }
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

/** Wake the scanner/inspect container ahead of need (customer opened "start transaction"), so the
 *  cold start overlaps filling the form instead of landing on the first document check. Fire-and-
 *  forget: no file is sent, nothing about the scanner is returned to the caller, and a failure here
 *  changes nothing — the first real check simply waits as it does today. */
export async function wakeScanner(env: Env): Promise<boolean> {
  if (scannerMode(env) !== 'clamav-http') return false
  try {
    const res = await scannerFetch(env, '/warm', new Uint8Array(0), 'application/octet-stream')
    await res.body?.cancel()
    return res.ok || res.status === 202
  } catch { return false }
}
