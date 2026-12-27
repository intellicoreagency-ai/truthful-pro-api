import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { STATUS_LABEL, useI18n, type Key } from './i18n'
import type { Status } from './api'

export function Badge({ status }: { status: Status }) {
  const { lang } = useI18n()
  return <span className={`badge b-${status}`}>{STATUS_LABEL[status][lang]}</span>
}

/**
 * Runs `load` on mount and whenever `deps` change; exposes reload. Ignores stale responses.
 * With `refreshMs`, live operational screens also refresh in the background at that interval and
 * whenever the tab regains focus/visibility. A background refresh never blanks the screen: it
 * keeps the last good data (and any form state around it) and a transient failure keeps showing it.
 */
export function useAsync<T>(load: () => Promise<T>, deps: unknown[], opts?: { refreshMs?: number }) {
  const [state, set] = useState<{ data?: T; error?: unknown; loading: boolean }>({ loading: true })
  const seq = useRef(0)
  const run = useCallback((background = false) => {
    const n = ++seq.current
    if (!background) set((s) => ({ ...s, loading: true }))
    load().then(
      (data) => { if (n === seq.current) set({ data, loading: false }) },
      (error) => { if (n === seq.current) set((s) => (background && s.data !== undefined ? { ...s, loading: false } : { error, loading: false })) },
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  useEffect(() => { run() }, [run])
  const refreshMs = opts?.refreshMs
  useEffect(() => {
    if (!refreshMs) return
    const tick = () => { if (document.visibilityState === 'visible') run(true) }
    const timer = window.setInterval(tick, refreshMs)
    window.addEventListener('focus', tick)
    document.addEventListener('visibilitychange', tick)
    return () => { window.clearInterval(timer); window.removeEventListener('focus', tick); document.removeEventListener('visibilitychange', tick) }
  }, [run, refreshMs])
  const reload = useCallback(() => run(false), [run])
  return { ...state, reload }
}

export function Card({ title, children }: { title?: string; children: ReactNode }) {
  return <section className="card section">{title && <h3>{title}</h3>}{children}</section>
}

export const shortId = (id: string) => id.slice(0, 8)

/** A label that wraps its control, so assistive technology reads them together. */
export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="field"><span>{label}</span>{children}</label>
}

export const NEXT: Partial<Record<Status, Status>> = { submitted: 'review', review: 'ready_for_authority', needs_documents: 'review', ready_for_authority: 'authority', authority: 'decision', decision: 'completed' }
export const ago = (ms: number, lang: 'ar' | 'en') => {
  const m = Math.max(0, Math.round((Date.now() - ms) / 60000))
  const rtf = new Intl.RelativeTimeFormat(lang === 'ar' ? 'ar' : 'en', { numeric: 'auto' })
  return m < 60 ? rtf.format(-m, 'minute') : m < 1440 ? rtf.format(-Math.round(m / 60), 'hour') : rtf.format(-Math.round(m / 1440), 'day')
}

/** Label key for why the automatic document check could not confirm a file. */
export const reasonKey = (r: string | null): Key => (['inspector_unavailable', 'unreadable', 'fields_not_found', 'photo_not_machine_checked', 'no_slot'].includes(r ?? '') ? `r_${r}` : 'r_other') as Key
