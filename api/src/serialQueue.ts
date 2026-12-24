/** Runs jobs one at a time, in arrival order. Returns null when too many are already waiting,
 *  so the caller can apply its own backpressure instead of queueing without bound. */
export class SerialQueue {
  private tail: Promise<unknown> = Promise.resolve()
  private waiting = 0
  constructor(private maxWaiting: number) {}
  async run<T>(job: () => Promise<T>): Promise<T | null> {
    if (this.waiting >= this.maxWaiting) return null
    this.waiting++
    const result = this.tail.then(job, job)
    this.tail = result.catch(() => {})
    try { return await result } finally { this.waiting-- }
  }
}
