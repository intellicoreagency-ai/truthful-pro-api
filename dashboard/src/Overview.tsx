import { useState } from 'react'
import { api, ApiError, STATUSES, type Overview as Ov, type Status } from './api'
import { STATUS_LABEL, useI18n, type Key } from './i18n'
import { SERVICE_NAMES } from './serviceNames'
import { Badge, Card, ago, reasonKey, shortId, useAsync } from './ui'

// Stages of an open request, in the server's order (STATUSES mirrors REQUEST_STATUSES).
const STAGES = STATUSES.filter((s): s is Status => !['draft', 'completed', 'cancelled', 'rejected'].includes(s))
const money = (fils: number) => new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(fils / 100)

export function Overview({ go, name }: { go: (hash: string) => void; name: string }) {
  const { t, lang } = useI18n()
  const stats = useAsync(() => api.stats(), [], { refreshMs: 30000 })
  const ov = useAsync(() => api.overview(), [], { refreshMs: 30000 })
  const d = stats.data, o = ov.data
  if ((stats.loading && !d) || (ov.loading && !o)) return <p className="muted">{t('loading')}</p>
  if (!d || !o) return <div className="msg">{t('failed')}</div>
  const today = new Intl.DateTimeFormat(lang === 'ar' ? 'ar-AE-u-nu-latn' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Dubai' }).format(new Date())
  return (
    <div className="ov">
      <header className="ov-head">
        <h1>{t('hello')} {name}</h1>
        <p className="muted">{today} · {lang === 'ar' ? 'توقيت دبي' : 'Dubai time'}</p>
      </header>

      <div className="sum" role="list">
        <Sum label={t('sumOpen')} value={STAGES.reduce((n, s) => n + (d.byStatus[s] ?? 0), 0)} hint={`${o.newToday} ${t('newToday')}`} onClick={() => go('#/requests')} />
        <Sum label={t('sumAttention')} value={o.attention.length} hint={t('attentionHint')} warn={o.attention.length > 0} onClick={() => go('#/requests')} />
        <Sum label={t('sumDocs')} value={o.docReview.length} hint={t('docReviewHint')} warn={o.docReview.length > 0} />
        {o.finance && <Sum label={t('collectedMonth')} value={`${money(o.finance.collectedMonth)}`} unit={t('aed')}
          hint={o.finance.unpaidInvoices.count ? `${o.finance.unpaidInvoices.count} ${t('unpaidInv')}` : t('sumAllPaid')} warn={o.finance.unpaidInvoices.count > 0} onClick={() => go('#/finance')} />}
      </div>

      <SectionHead title={t('ops')} sub={t('opsSub')} />
      <div className="kpis">
        {STAGES.map((s) => (
          <button key={s} className={`kpi stage b-${s}`} onClick={() => go(`#/requests?status=${s}`)}>
            <b>{d.byStatus[s] ?? 0}</b><span>{STATUS_LABEL[s][lang]}</span>
          </button>
        ))}
        <div className="kpi stage b-submitted"><b>{o.newToday}</b><span>{t('newToday')}</span></div>
        <div className="kpi stage b-completed"><b className="good">{o.completedToday}</b><span>{t('doneToday')}</span></div>
      </div>
      <div className="two" style={{ marginTop: 14 }}>
        <DocReview items={o.docReview} go={go} reload={ov.reload} />
        <Card title={`${t('attention')} · ${t('attentionHint')}`}>
          {o.attention.length === 0 ? <p className="muted">{t('noAttention')}</p> : o.attention.map((a) => (
            <button key={a.id} className="row-btn" onClick={() => go(`#/requests/${a.id}`)}>
              <span><b>{a.title?.[lang] ?? '—'}</b> <span className="muted small">{a.customer} · #{shortId(a.id)}</span></span>
              <span className="row"><Badge status={a.status} /><span className="tag">{a.waitingHours} {t('waitingH')}</span></span>
            </button>
          ))}
        </Card>
      </div>

      {o.finance && <Finance f={o.finance} />}
      {o.sales && <Sales s={o.sales} go={go} />}

      <div className="two" style={{ marginTop: 22 }}>
        <Card title={t('activity')}>
          {o.activity.length === 0 && <p className="muted">—</p>}
          <ul className="tl">
            {o.activity.slice(0, 8).map((e) => (
              <li key={e.id} className={e.internal ? 'int' : ''}>
                <a href={`#/requests/${e.requestId}`}>{e.title?.[lang] ?? '—'}</a> · {lang === 'ar' ? e.text_ar : e.text_en}{e.internal && <span className="tag">{t('internal')}</span>}
                <div className="when">{e.customer} · {ago(e.at, lang)}</div>
              </li>
            ))}
          </ul>
        </Card>
        {o.workload.length > 1 && (
          <Card title={t('workload')}>
            {o.workload.map((w) => <div className="file" key={w.id}><b>{w.name}</b><span className="tag">{w.n} {t('openReq')}</span></div>)}
          </Card>
        )}
      </div>
    </div>
  )
}

/** One headline block: the number first, what it means under it; tap to open the list behind it. */
function Sum({ label, value, unit, hint, warn, onClick }: { label: string; value: number | string; unit?: string; hint: string; warn?: boolean; onClick?: () => void }) {
  const body = <><span className="sum-l">{label}</span><b className="sum-v">{value}{unit && <small> {unit}</small>}</b><span className={`sum-h${warn ? ' sum-warn' : ''}`}>{hint}</span></>
  return onClick ? <button role="listitem" className="sum-b" onClick={onClick}>{body}</button> : <div role="listitem" className="sum-b">{body}</div>
}

const SectionHead = ({ title, sub }: { title: string; sub: string }) => <h2 className="sec-h">{title} <small>{sub}</small></h2>

function DocReview({ items, go, reload }: { items: Ov['docReview']; go: (h: string) => void; reload: () => void }) {
  const { t, lang } = useI18n()
  const [busy, setBusy] = useState('')
  const [msg, setMsg] = useState('')
  const run = async (id: string, fn: () => Promise<unknown>, done: Key) => {
    setBusy(id); setMsg('')
    try { await fn(); setMsg(t(done)); reload() } catch (e) { setMsg(`${t('failed')}${e instanceof ApiError && e.code === 'invalid_transition' ? ' · ' + t('invalidTransition') : ''}`) } finally { setBusy('') }
  }
  return (
    <Card title={`${t('docReview')} · ${t('docReviewHint')}`}>
      {msg && <p className="small" role="status">{msg}</p>}
      {items.length === 0 ? <p className="muted">{t('noDocReview')}</p> : items.map((f) => {
        const label = f.label?.[lang] || (lang === 'ar' ? 'مستند' : 'Document')
        return (
          <div key={f.fileId} className="doc-row">
            <button className="linkbtn" onClick={() => go(`#/requests/${f.requestId}`)}>
              <b>{label}</b> <span className="muted small">#{shortId(f.requestId)}{f.title ? ' · ' + f.title[lang] : ''}</span>
              <span className="warn small">{t(reasonKey(f.reason))} · {ago(f.at, lang)}</span>
            </button>
            <span className="row">
              <button className="btn sm" disabled={!!busy} onClick={() => { if (window.confirm(t('askCopyNote'))) void run(f.fileId, () => api.missing(f.requestId, [{ labelAr: f.label?.ar || 'مستند', labelEn: f.label?.en || 'Document', noteAr: 'المستند غير واضح أو ليس المطلوب. يرجى رفع نسخة واضحة.', noteEn: 'The document is unclear or not the one requested. Please upload a clear copy.', docSlot: f.slot ?? undefined }]), 'askCopyDone') }}>{t('askCopy')}</button>
              <button className="btn sm primary" disabled={!!busy} onClick={() => void run(f.fileId, () => api.acceptFile(f.requestId, f.fileId), 'acceptDone')}>{t('acceptDoc')}</button>
            </span>
          </div>
        )
      })}
    </Card>
  )
}

function Finance({ f }: { f: NonNullable<Ov['finance']> }) {
  const { t } = useI18n()
  const oldest = f.unpaidInvoices.oldestAt ? Math.floor((Date.now() - f.unpaidInvoices.oldestAt) / 86400_000) : null
  return (
    <>
      <SectionHead title={t('finance')} sub={t('finSub')} />
      <div className="kpis four">
        <div className="kpi"><span>{t('collectedToday')}</span><b>{money(f.collectedToday)} <small>{t('aed')}</small></b></div>
        <div className="kpi"><span>{t('collectedMonth')}</span><b>{money(f.collectedMonth)} <small>{t('aed')}</small></b></div>
        <div className="kpi"><span>{t('quotesPending')}</span><b>{f.quotesPending.count}</b><em>{t('worth')} {money(f.quotesPending.totalFils)} {t('aed')}</em></div>
        <div className="kpi"><span>{t('unpaidInv')}</span><b className={f.unpaidInvoices.count ? 'bad' : ''}>{f.unpaidInvoices.count}</b>
          {f.unpaidInvoices.count > 0 && <em className="bad">{t('outstanding')} {money(f.unpaidInvoices.outstandingFils)} {t('aed')}{oldest !== null ? ` · ${t('oldestDays')} ${oldest} ${t('days')}` : ''}</em>}</div>
      </div>
      <Card title={`${t('chart30')} · ${t('chartHint')}`}><Spark days={f.last30Days} /></Card>
    </>
  )
}

/** 30-day area chart. Oldest day on the reading-start side; the total is also given as text for screen readers. */
function Spark({ days }: { days: number[] }) {
  const { t, lang } = useI18n()
  const total = days.reduce((a, b) => a + b, 0)
  if (total === 0) return <p className="muted">{t('chartEmpty')}</p>
  const W = 600, H = 120, max = Math.max(...days), step = W / (days.length - 1)
  const pts = days.map((v, i) => [lang === 'ar' ? W - i * step : i * step, H - 6 - (v / max) * (H - 16)] as const)
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
  return (
    <svg className="spark" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={`${t('chart30')}: ${money(total)} ${t('aed')}`}>
      <defs><linearGradient id="sg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#C99B4A" stopOpacity=".35" /><stop offset="1" stopColor="#C99B4A" stopOpacity="0" /></linearGradient></defs>
      <path d={`${line} L${pts[pts.length - 1]![0]},${H} L${pts[0]![0]},${H} Z`} fill="url(#sg)" />
      <path d={line} fill="none" stroke="#A8782F" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

function Sales({ s, go }: { s: NonNullable<Ov['sales']>; go: (h: string) => void }) {
  const { t, lang } = useI18n()
  const by = [['resident', s.requestsByApplicant.resident], ['visitor', s.requestsByApplicant.visitor], ['unset', s.requestsByApplicant.unset]] as const
  const maxA = Math.max(1, ...by.map(([, n]) => n)), maxS = Math.max(1, ...s.topServices.map((x) => x.n)), maxSrc = Math.max(1, ...s.bySource.map((x) => x.requests))
  const name = (id: string) => { const x = SERVICE_NAMES.find((n) => n.id === id); return x ? x[lang] : id }
  return (
    <>
      <SectionHead title={t('sales')} sub={t('salesSub')} />
      <div className="three">
        <div className="card section"><h3>{t('newCustomers')}</h3><b className="big">{s.newCustomers}</b></div>
        <div className="card section"><h3>{t('byApplicant')}</h3>
          {by.map(([k, n]) => (
            <button key={k} className="bar-row" onClick={() => go(`#/requests?applicant=${k}`)}>
              <span>{t(k === 'unset' ? 'unsetApplicant' : k)}</span><span className="bar"><i style={{ width: `${(n / maxA) * 100}%` }} className={k === 'visitor' ? 'gold' : ''} /></span><b>{n}</b>
            </button>
          ))}
        </div>
        <div className="card section"><h3>{t('topServices')}</h3>
          {s.topServices.length === 0 ? <p className="muted">{t('noData')}</p> : s.topServices.map((x) => (
            <div key={x.id} className="bar-row"><span>{name(x.id)}</span><span className="bar"><i style={{ width: `${(x.n / maxS) * 100}%` }} /></span><b>{x.n}</b></div>
          ))}
        </div>
      </div>
      <div className="card section"><h3>{t('bySource')}</h3>
        {s.bySource.length === 0 ? <p className="muted">{t('noData')}</p> : s.bySource.map((x) => (
          <div key={x.source} className="bar-row"><span>{x.source === 'direct' ? t('direct') : x.source}</span><span className="bar"><i style={{ width: `${(x.requests / maxSrc) * 100}%` }} /></span><b>{x.requests} · {x.completed} ✓</b></div>
        ))}
      </div>
    </>
  )
}
