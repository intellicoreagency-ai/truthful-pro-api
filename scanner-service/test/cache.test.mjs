// Synthetic bytes only. The cache must return exactly what a fresh reading would, and must never
// remember a failed/empty reading (that would turn a transient failure into a wrong refusal).
process.env.SCANNER_TOKEN = 'test-token-at-least-24-chars-long'
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
const { cachedResult } = await import('../server.mjs')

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

  it('an empty/failed reading is not remembered: the next attempt reads again', async () => {
    let reads = 0
    const produce = async () => { reads++; return reads === 1 ? '' : 'readable now' }
    const bytes = Buffer.from('flaky-file')
    assert.equal(await cachedResult('inspect', bytes, produce, (t) => t.trim().length > 0), '')
    assert.equal(await cachedResult('inspect', bytes, produce, (t) => t.trim().length > 0), 'readable now')
    assert.equal(reads, 2)
  })
})
