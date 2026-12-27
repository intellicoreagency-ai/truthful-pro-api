// Tiny HTTPS-fronted bridge between the Worker and a ClamAV daemon (clamd). It never stores files.
// POST /scan  (Authorization: Bearer <SCANNER_TOKEN>, body = file bytes)  ->  {"status":"clean"|"infected"|"error"}
// POST /inspect (same auth, body = PDF/JPEG/PNG) -> {"text": "..."}: PDF text (pdftotext), else OCR (tesseract, Arabic + English).
//   Runs here, on our own host: documents never go to a third party. Files live only in a private temp dir that is removed; text is never logged.
import http from 'node:http'
import net from 'node:net'
import crypto from 'node:crypto'
import { execFile } from 'node:child_process'
import { mkdtemp, writeFile, rm, readdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'

const TOKEN = process.env.SCANNER_TOKEN ?? ''
const CLAMD_HOST = process.env.CLAMD_HOST ?? '127.0.0.1'
const CLAMD_PORT = Number(process.env.CLAMD_PORT ?? 3310)
const PORT = Number(process.env.PORT ?? 8080)
const MAX = 6 * 1024 * 1024
if (TOKEN.length < 24) { console.error('SCANNER_TOKEN (>= 24 chars) is required'); process.exit(1) }

const safeEq = (a, b) => { const x = crypto.createHash('sha256').update(a).digest(), y = crypto.createHash('sha256').update(b).digest(); return crypto.timingSafeEqual(x, y) }

/** clamd INSTREAM protocol: "zINSTREAM\0", then [4-byte big-endian length][chunk]..., then a zero length. */
export function scanWithClamd(bytes, host = CLAMD_HOST, port = CLAMD_PORT) {
  return new Promise((resolve) => {
    const sock = net.connect({ host, port }); let out = ''; let done = false
    const finish = (v) => { if (!done) { done = true; sock.destroy(); resolve(v) } }
    sock.setTimeout(15000, () => finish('error'))
    sock.on('error', () => finish('error'))
    sock.on('data', (d) => { out += d.toString() })
    sock.on('end', () => finish(/FOUND\s*$/m.test(out.replace(/\0/g, '\n')) ? 'infected' : /OK\s*$/m.test(out.replace(/\0/g, '\n')) ? 'clean' : 'error'))
    sock.on('connect', () => {
      sock.write('zINSTREAM\0')
      for (let i = 0; i < bytes.length; i += 65536) { const chunk = bytes.subarray(i, i + 65536); const len = Buffer.alloc(4); len.writeUInt32BE(chunk.length); sock.write(len); sock.write(chunk) }
      sock.write(Buffer.alloc(4))
    })
  })
}

const run = promisify(execFile)
const tool = (cmd, args) => run(cmd, args, { timeout: 25000, maxBuffer: 4 * 1024 * 1024 }).then((r) => r.stdout, () => '')
/** OCR one image. A phone photo of a passport (glare, borders, the MRZ strip) often defeats
 *  tesseract's default page segmentation, so read as a uniform block first (--psm 6), and when
 *  that yields little, also as sparse text (--psm 11, finds the MRZ and headings anywhere) and
 *  combine both readings for the type check. */
async function ocr(file) {
  const block = await tool('tesseract', [file, '-', '-l', 'ara+eng', '--psm', '6'])
  if (block.replace(/\s/g, '').length >= 120) return block
  const sparse = await tool('tesseract', [file, '-', '-l', 'ara+eng', '--psm', '11'])
  return sparse.trim() ? block + '\n' + sparse : block
}
/** Text inside a document: the PDF's own text layer first; scanned PDFs (little text) and images go through OCR. */
export async function readText(bytes) {
  const dir = await mkdtemp(join(tmpdir(), 'inspect-'))
  try {
    const isPdf = bytes.subarray(0, 5).toString('latin1') === '%PDF-'
    const isPng = bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47
    const file = join(dir, isPdf ? 'in.pdf' : isPng ? 'in.png' : 'in.jpg')
    await writeFile(file, bytes, { mode: 0o600 })
    let text = ''
    if (isPdf) {
      text = await tool('pdftotext', ['-l', '2', '-layout', file, '-'])
      if (text.replace(/\s/g, '').length < 40) { // scanned: render the first page and read it
        await tool('pdftoppm', ['-r', '200', '-f', '1', '-l', '1', '-png', file, join(dir, 'page')])
        const page = (await readdir(dir)).find((f) => f.startsWith('page') && f.endsWith('.png'))
        if (page) text = await ocr(join(dir, page))
      }
    } else text = await ocr(file)
    return text.slice(0, 20000)
  } finally { await rm(dir, { recursive: true, force: true }) }
}

// The same file is normally read twice in quick succession: once by the instant check when the customer
// picks it, again at upload. OCR (tesseract ara+eng) is the slow part, so remember the result for the
// identical bytes (sha256) for a few minutes, in this process's memory only: never logged, never written
// to disk, bounded, and only for a successful reading. An empty/failed reading is NOT remembered, so a
// transient failure is retried at upload exactly as today; a wrong document still returns the same text
// and is still refused by the API, and an unreadable file still goes to manual review.
const CACHE_TTL_MS = 10 * 60_000
const CACHE_MAX = 64
const resultCache = new Map() // `${kind}:${sha256}` -> { value, expires, timer }
const inFlight = new Map() // same key -> Promise, so concurrent identical requests share one OCR/scan
// Extracted document text must not linger past its 10 minutes just because no new file arrived to
// trigger a lazy expiry check: every entry carries its own timer that drops it (and the only
// reference to the text) the moment it expires. unref() so a pending wipe never keeps the process up.
function dropCached(key) {
  const entry = resultCache.get(key)
  if (entry) { clearTimeout(entry.timer); entry.value = ''; resultCache.delete(key) }
}
export const cacheSize = () => resultCache.size // tests only: proves the timer wiped the entry
export async function cachedResult(kind, bytes, produce, cacheable, ttlMs = CACHE_TTL_MS) {
  const key = kind + ':' + crypto.createHash('sha256').update(bytes).digest('hex')
  const hit = resultCache.get(key)
  if (hit && hit.expires > Date.now()) return hit.value
  if (hit) dropCached(key)
  const pending = inFlight.get(key)
  if (pending) return pending
  const work = (async () => {
    const value = await produce()
    if (cacheable(value)) {
      const entry = { value, expires: Date.now() + ttlMs, timer: null }
      entry.timer = setTimeout(() => { if (resultCache.get(key) === entry) dropCached(key) }, ttlMs)
      entry.timer.unref?.()
      resultCache.set(key, entry)
      while (resultCache.size > CACHE_MAX) dropCached(resultCache.keys().next().value) // evict oldest
    }
    return value
  })()
  inFlight.set(key, work)
  try { return await work } finally { inFlight.delete(key) }
}
export const cachedInspect = (bytes) => cachedResult('inspect', bytes, () => readText(bytes), (text) => text.trim().length > 0)
export const cachedScan = (bytes) => cachedResult('scan', bytes, () => scanWithClamd(bytes), (status) => status === 'clean' || status === 'infected')

// Readiness must prove detection, not just that clamd answers: a daemon with
// a missing/empty signature database happily returns OK ("clean") for
// everything. The canonical EICAR file (string at offset 0, 68 bytes) is the
// one input every signature database must flag, so /ready requires clamd to
// call it infected AND a benign probe clean; anything else is not ready and
// /scan stays fail-closed (pending, never clean) upstream.
const EICAR = Buffer.from('X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*')
export const clamdReady = async () =>
  (await scanWithClamd(Buffer.from('scanner readiness probe'))) === 'clean' &&
  (await scanWithClamd(EICAR)) === 'infected'

let readyAt = 0, readyOk = false
export const server = http.createServer(async (req, res) => {
  const send = (code, body) => { res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(body)) }
  if (req.method === 'GET' && req.url === '/health') return send(200, { ok: true })
  if (req.method === 'GET' && req.url === '/ready') {
    if (Date.now() - readyAt > 2000) { readyOk = await clamdReady(); readyAt = Date.now() }
    return send(readyOk ? 200 : 503, { ready: readyOk })
  }
  if (req.method !== 'POST' || (req.url !== '/scan' && req.url !== '/inspect' && req.url !== '/warm')) return send(404, { error: 'not_found' })
  const auth = req.headers.authorization ?? ''
  if (!auth.startsWith('Bearer ') || !safeEq(auth.slice(7), TOKEN)) return send(401, { error: 'unauthorized' })
  if (req.url === '/warm') {
    // Wake-up only (customer opened "start transaction"): start exercising clamd in the background
    // so it is ready by upload time. No file, no data in or out; the answer reveals nothing.
    clamdReady().then((v) => { readyOk = v; readyAt = Date.now() }, () => {})
    return send(202, { ok: true })
  }
  const chunks = []; let size = 0
  for await (const c of req) { size += c.length; if (size > MAX) { req.destroy(); return } chunks.push(c) }
  if (req.url === '/inspect') {
    try { return send(200, { text: await cachedInspect(Buffer.concat(chunks)) }) }
    catch { return send(502, { error: 'inspection_failed' }) }
  }
  const status = await cachedScan(Buffer.concat(chunks))
  send(status === 'error' ? 502 : 200, { status })
})
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) server.listen(PORT, () => console.log('scanner bridge on', PORT))
