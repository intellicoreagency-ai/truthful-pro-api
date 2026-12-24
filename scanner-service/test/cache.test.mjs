// Synthetic bytes only. The cache must return exactly what a fresh reading would, and must never
// remember a failed/empty reading (that would turn a transient failure into a wrong refusal).
process.env.SCANNER_TOKEN = 'test-token-at-least-24-chars-long'
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
const { cachedResult, cacheSize, server } = await import('../server.mjs')

describe('scanner result cache', () => {
  it('reads identical bytes once (check, then upload) and returns the same text', async () => {
    let reads = 0
    const produce = async () => { reads++; return 'PASSPORT synthetic text' }
    const bytes = Buffer.from('same-file-bytes-1')
    assert.equal(await cachedResult('inspect', bytes, produce, (t) => t.trim().length > 0), 'PASSPORT synthetic text')
    assert.equal(await cachedResult('inspect', bytes, produce, (t) => t.trim().length > 0), 'PASSPORT synthetic text')
    assert.equal(reads, 1)
  })

  it('different bytes are read separately, and scan/inspect do not share entries', async () => {
    let reads = 0
    const produce = async () => { reads++; return 'text-' + reads }
    const cacheable = () => true
    assert.equal(await cachedResult('inspect', Buffer.from('file-a'), produce, cacheable), 'text-1')
    assert.equal(await cachedResult('inspect', Buffer.from('file-b'), produce, cacheable), 'text-2')
    assert.equal(await cachedResult('scan', Buffer.from('file-a'), produce, cacheable), 'text-3')
  })

  it('concurrent identical requests share one reading', async () => {
    let reads = 0
    const produce = async () => { reads++; await new Promise((r) => setTimeout(r, 30)); return 'shared' }
    const bytes = Buffer.from('concurrent-file')
    const [a, b] = await Promise.all([
      cachedResult('inspect', bytes, produce, () => true),
      cachedResult('inspect', bytes, produce, () => true),
    ])
    assert.equal(a, 'shared'); assert.equal(b, 'shared'); assert.equal(reads, 1)
  })

  it('wipes the entry by timer at expiry, with no new request to trigger lazy eviction', async () => {
    let reads = 0
    const produce = async () => { reads++; return 'expiring synthetic text' }
    const bytes = Buffer.from('expiring-file')
    const before = cacheSize()
    assert.equal(await cachedResult('inspect', bytes, produce, () => true, 40), 'expiring synthetic text')
    assert.equal(cacheSize(), before + 1)
    await new Promise((r) => setTimeout(r, 120)) // nobody asks again; the timer alone must wipe it
    assert.equal(cacheSize(), before)
    assert.equal(await cachedResult('inspect', bytes, produce, () => true, 40), 'expiring synthetic text')
    assert.equal(reads, 2) // re-read after wipe, not served from a lingering entry
    await new Promise((r) => setTimeout(r, 120))
    assert.equal(cacheSize(), before)
  })

  it('an empty/failed reading is not remembered: the next attempt reads again', async () => {
    let reads = 0
    const produce = async () => { reads++; return reads === 1 ? '' : 'readable now' }
    const bytes = Buffer.from('flaky-file')
    assert.equal(await cachedResult('inspect', bytes, produce, (t) => t.trim().length > 0), '')
    assert.equal(await cachedResult('inspect', bytes, produce, (t) => t.trim().length > 0), 'readable now')
    assert.equal(reads, 2)
  })
})

describe('scanner bridge routes', () => {
  it('/warm needs the bearer token, answers 202 with no data, and /inspect does not wait for ClamAV', async () => {
    await new Promise((r) => server.listen(0, '127.0.0.1', r))
    try {
      const base = `http://127.0.0.1:${server.address().port}`
      const token = process.env.SCANNER_TOKEN
      assert.equal((await fetch(base + '/warm', { method: 'POST' })).status, 401)
      const warm = await fetch(base + '/warm', { method: 'POST', headers: { authorization: 'Bearer ' + token } })
      assert.equal(warm.status, 202)
      assert.deepEqual(await warm.json(), { ok: true })
      // No clamd is running in this test: /ready would fail, but /inspect must still answer at once.
      const started = Date.now()
      const inspect = await fetch(base + '/inspect', { method: 'POST', headers: { authorization: 'Bearer ' + token }, body: Buffer.from('not-an-image') })
      assert.equal(inspect.status, 200)
      assert.equal(typeof (await inspect.json()).text, 'string')
      assert.ok(Date.now() - started < 5000, 'inspect waited on something')
    } finally { server.close() }
  })
})
