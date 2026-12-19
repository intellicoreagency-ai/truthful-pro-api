import type { Env } from './types'
import { scannerFetch, scannerMode } from './scanner'

// Reads the text inside an uploaded file so docMatch can tell which document it is. The reading happens on our own scanner
// service (/inspect: PDF text, OCR for images and scanned pages), never at a third party. The text is used in memory and discarded.
export type InspectMode = 'none' | 'fake-test' | 'ocr-http'
export const inspectMode = (env: Env): InspectMode => {
  if (env.INSPECT_MODE === 'ocr-http' && scannerMode(env) === 'clamav-http') return 'ocr-http' // same trusted host and token as the malware scan
  return env.INSPECT_MODE === 'fake-test' && env.ENVIRONMENT !== 'production' ? 'fake-test' : 'none'
}

/** null = no reading (no inspector, outage, timeout): the caller must not accept the file as matching. */
export async function readDocumentText(env: Env, bytes: Uint8Array, mime: string): Promise<string | null> {
  const mode = inspectMode(env)
  if (mode === 'fake-test') {
    // Tests use synthetic files: the text of a PDF is its (uncompressed) content; a test image has no readable text.
    return mime === 'application/pdf' ? new TextDecoder('utf-8').decode(bytes).replace(/[^\S\n]+/g, ' ') : ''
  }
  if (mode === 'ocr-http') {
    try {
      const res = await scannerFetch(env, '/inspect', bytes, mime)
      if (res.ok) { const j = (await res.json()) as { text?: unknown }; if (typeof j.text === 'string') return j.text.slice(0, 20000) }
    } catch { /* outage: no reading */ }
  }
  return null
}
