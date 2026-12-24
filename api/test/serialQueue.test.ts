import { describe, expect, it } from 'vitest'
import { SerialQueue } from '../src/serialQueue'

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

describe('SerialQueue (scanner container front-end)', () => {
  it('runs concurrent document checks one at a time, in order, instead of rejecting them', async () => {
    const q = new SerialQueue(16)
    const order: number[] = []
    let active = 0, maxActive = 0
    const job = (n: number) => async () => {
      active++; maxActive = Math.max(maxActive, active)
      await sleep(20 - n) // later jobs would finish first if they ran in parallel
      order.push(n); active--
      return n
    }
    await expect(Promise.all([q.run(job(1)), q.run(job(2)), q.run(job(3)), q.run(job(4))]))
      .resolves.toEqual([1, 2, 3, 4])
    expect(order).toEqual([1, 2, 3, 4])
    expect(maxActive).toBe(1)
  })

  it('still applies backpressure past the waiting bound', async () => {
    const q = new SerialQueue(2)
    const slow = () => sleep(30).then(() => 'done')
    const results = Promise.all([q.run(slow), q.run(slow), q.run(slow)])
    await expect(results).resolves.toEqual(['done', 'done', null]) // third: caller answers 429 scanner_busy
  })

  it('a failed job does not block the jobs behind it', async () => {
    const q = new SerialQueue(16)
    await expect(q.run(async () => { throw new Error('scanner down') })).rejects.toThrow('scanner down')
    await expect(q.run(async () => 'next')).resolves.toBe('next')
  })
})
