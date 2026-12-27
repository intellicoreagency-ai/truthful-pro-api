import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useAsync } from '../src/ui'

afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks() })

describe('useAsync live refresh (manager screens)', () => {
  it('refreshes in the background, on focus, and keeps last good data after a transient failure', async () => {
    vi.useFakeTimers()
    let value = 0
    let fail = false
    const load = vi.fn(async () => { if (fail) throw new Error('offline'); return ++value })
    const { result, unmount } = renderHook(() => useAsync(load, [], { refreshMs: 30000 }))
    await act(async () => {})
    expect(result.current.data).toBe(1)
    expect(load).toHaveBeenCalledTimes(1)

    // A client submits/uploads/pays while the manager screen stays open: no manual reload needed.
    await act(async () => { vi.advanceTimersByTime(30000) })
    expect(result.current.data).toBe(2)
    expect(result.current.loading).toBe(false)

    // Returning to the tab refreshes immediately instead of waiting for the next interval.
    await act(async () => { window.dispatchEvent(new Event('focus')) })
    expect(result.current.data).toBe(3)

    // A transient network failure must not blank the manager screen.
    fail = true
    await act(async () => { vi.advanceTimersByTime(30000) })
    expect(result.current.data).toBe(3)
    expect(result.current.error).toBeUndefined()

    unmount()
    const calls = load.mock.calls.length
    await act(async () => { vi.advanceTimersByTime(90000); window.dispatchEvent(new Event('focus')) })
    expect(load).toHaveBeenCalledTimes(calls)
  })

  it('does not poll screens that did not opt in', async () => {
    vi.useFakeTimers()
    const load = vi.fn(async () => 'once')
    const { result } = renderHook(() => useAsync(load, []))
    await act(async () => {})
    expect(result.current.data).toBe('once')
    await act(async () => { vi.advanceTimersByTime(120000); window.dispatchEvent(new Event('focus')) })
    expect(load).toHaveBeenCalledTimes(1)
  })
})
