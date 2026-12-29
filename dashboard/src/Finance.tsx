import PRICING_JSON from './pricing.generated.json'
import { useState } from 'react'
import { ApiError, api, type FinDoc, type Finance, type FinPayment, type GovStage, type QuoteLine, type Role } from './api'
import { useI18n, type Key } from './i18n'
import { Badge as _B, Card, Field, shortId, useAsync } from './ui'

void _B
/** "350.50" -> 35050 using integer arithmetic only. */
export function aedToFils(v: string): number | null {
  const m = /^(\d{1,7})(?:\.(\d{1,2}))?$/.exec(v.trim())
  if (!m) return null
  const n = Number(m[1]) * 100 + Number((m[2] ?? '').padEnd(2, '0'))
  return n > 0 ? n : null
}
export const fmtFils = (f: number) => `AED ${String(Math.floor(Math.abs(f) / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}.${String(Math.abs(f) % 100).padStart(2, '0')}`

const errKey = (e: unknown): Key => {
  const c = e instanceof ApiError ? e.code : ''
  return c === 'amount_changed' ? 'e_amount_changed' : c === 'scan_pending' ? 'e_scan' : c === 'second_approver_required' ? 'e_second' : c === 'exceeds_balance' || c === 'exceeds_paid' ? 'e_exceeds' : c === 'reference_used' ? 'e_refref' : c === 'invalid_request' || c === 'invalid_items' ? 'e_bad' : 'failed'
}

export function openDocument(setPreview: (p: { url: string; mime: string; name: string }) => void, doc: FinDoc) {
  return api.docBlob(doc.id).then((b) => setPreview({ url: URL.createObjectURL(new Blob([b], { type: 'text/html' })), mime: 'text/html', name: doc.number }))
}

type Pricing = { fee: number | null; ours: (number | null)[]; quoteOnly?: { fromAed: number; awardedRate: number }; gov: { title: { ar: string; en: string }; note: { ar: string; en: string }; lines: { ar: string; en: string; aed: string }[]; totals: { ar: string; en: string; aed: number | null }[]; lump?: true } | null }
const PRICING = PRICING_JSON as Record<string, Pricing>

export function FinanceCard({ requestId, role, setPreview, priceKey }: { requestId: string; role: Role; setPreview: (p: { url: string; mime: string; name: string }) => void; priceKey?: string }) {
  const { t, lang, fmt } = useI18n()
  const { data: f, reload } = useAsync(() => api.finance(requestId), [requestId], { refreshMs: 30000 })
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [lines, setLines] = useState<{ kind: QuoteLine['kind']; ar: string; en: string; amount: string }[]>([{ kind: 'service_fee', ar: '', en: '', amount: '' }])
  const [payAmt, setPayAmt] = useState(''); const [payMethod, setPayMethod] = useState('cash'); const [payRef, setPayRef] = useState('')
  const [refAmt, setRefAmt] = useState(''); const [refRes, setRefRes] = useState<'to_customer' | 'to_credit'>('to_customer'); const [payUrl, setPayUrl] = useState(''); const [govAmt, setGovAmt] = useState(''); const [govUrl, setGovUrl] = useState('')
  const canFin = role === 'owner' || role === 'manager' || role === 'accountant'
  const canRefund = role === 'owner' || role === 'manager'
  const run = async (fn: () => Promise<unknown>, ok?: string) => {
    setMsg(null)
    try { await fn(); setMsg({ ok: true, text: ok ?? t('saved') }); reload() } catch (e) { setMsg({ ok: false, text: t(errKey(e)) }); reload() }
  }
  if (!f) return null
  const draft = f.quotes.find((q) => q.status === 'draft')
  const live = [...f.quotes].filter((q) => q.status !== 'draft').pop()
  const stateLabel: Record<string, Key> = { unpriced: 'stUnpriced', awaiting_payment: 'stAwaiting', partial: 'stPartial', paid: 'stPaid', refunded: 'stRefunded' }
  const qLabel: Record<string, Key> = { draft: 'quoteDraft', issued: 'quoteIssued', accepted: 'quoteAccepted', superseded: 'quoteSuperseded', declined: 'quoteDeclined' }
  const pending = f.quotes.find((q) => q.status === 'issued')
  const dLabel: Record<string, Key> = { quote: 'dQuote', invoice: 'dInvoice', receipt: 'dReceipt', credit_note: 'dCredit' }
  const kLabel: Record<string, Key> = { government_fee: 'kGov', service_fee: 'kSvc' }
  const pLabel: Record<string, Key> = { pending_verification: 'pPending', approved: 'pApproved', rejected: 'pRejected' }
  const parsed = lines.map((l) => ({ ...l, fils: aedToFils(l.amount) }))
  const valid = parsed.length > 0 && parsed.every((l) => l.fils && l.ar.trim() && l.en.trim())
  const inv = f.documents.find((d) => d.doc_type === 'invoice' && d.status === 'issued')
  // the last cancelled invoice of the accepted quote can be issued again (never edited)
  const accepted = f.quotes.find((q) => q.status === 'accepted')
  const voided = !inv && accepted ? f.documents.filter((d) => d.doc_type === 'invoice' && d.status === 'void' && d.related_id === accepted.id).pop() : undefined
  const paymentsOnly = f.payments.filter((p) => p.kind === 'payment')

  return (
    <Card title={t('finance')}>
      <div className="msg bad">{t('finTest')}</div>
      <p className="muted small">{f.tax.trn ? `${t('taxReg')} · TRN ${f.tax.trn} · ${f.tax.rateBp / 100}%` : t('taxNotReg')}</p>
      {msg && <div className={`msg ${msg.ok ? 'ok' : ''}`} role="status">{msg.text}</div>}
      <dl className="kv">
        <dt>{t('total')}</dt><dd dir="ltr" style={{ textAlign: lang === 'ar' ? 'right' : 'left' }}><b>{fmtFils(f.totals.total)}</b> <span className="tag">{t(stateLabel[f.totals.state] ?? 'stUnpriced')}</span></dd>
        <dt>{t('paid')}</dt><dd dir="ltr" style={{ textAlign: lang === 'ar' ? 'right' : 'left' }}>{fmtFils(f.totals.paid)}</dd>
        <dt>{t('refunded')}</dt><dd dir="ltr" style={{ textAlign: lang === 'ar' ? 'right' : 'left' }}>{fmtFils(f.totals.refunded)}</dd>
        <dt>{t('pendingAmt')}</dt><dd dir="ltr" style={{ textAlign: lang === 'ar' ? 'right' : 'left' }}>{fmtFils(f.totals.pending)}</dd>
        <dt>{t('remaining')}</dt><dd dir="ltr" style={{ textAlign: lang === 'ar' ? 'right' : 'left' }}><b>{fmtFils(f.totals.remaining)}</b></dd>
      </dl>

      <h3 style={{ marginTop: 14 }}>{t('feeStatement')}</h3>
      {f.quotes.filter((q) => q.status !== 'draft').map((q) => (
        <div className="file" key={q.id}><span>v{q.version} · <span dir="ltr">{q.number}</span>{q.invoiceNumber ? <> → <span dir="ltr">{q.invoiceNumber}</span></> : null} · <span dir="ltr">{fmtFils(q.total_fils)}</span>{q.declined_at && q.decline_reason ? <><br /><span className="muted small">{t('declineReason')}: {q.decline_reason}</span></> : null}</span><span className={`badge ${q.status === 'accepted' ? 'b-completed' : q.status === 'issued' ? 'b-review' : q.declined_at ? 'b-rejected' : 'b-draft'}`}>{t(qLabel[q.declined_at ? 'declined' : q.status] ?? 'quoteDraft')}</span></div>
      ))}
      {pending && <div className="msg" role="status">{t('quoteWaiting')}</div>}
      {(
        <div role="group" aria-label={t('quoteDraft')} style={{ marginTop: 8 }}>
          <p className="muted small">{t(inv ? 'requoteNote' : 'quoteNote')}</p>
          <PriceGuide p={priceKey ? PRICING[priceKey] : undefined} add={(l) => setLines([...lines.filter((x) => x.amount || x.ar), l])} />
          <b className="small">{t('quoteDraft')}{draft ? ` v${draft.version}` : ''}</b>
          {lines.map((l, i) => (
            <div key={i} className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: 8, margin: '6px 0' }}>
              <Field label={t('lineKind')}><select value={l.kind} onChange={(e) => setLines(lines.map((x, j) => (j === i ? { ...x, kind: e.target.value as QuoteLine['kind'] } : x)))}><option value="government_fee">{t('kGov')}</option><option value="service_fee">{t('kSvc')}</option></select></Field>
              <Field label={t('amountAed')}><input dir="ltr" inputMode="decimal" placeholder="350.50" value={l.amount} onChange={(e) => setLines(lines.map((x, j) => (j === i ? { ...x, amount: e.target.value } : x)))} /></Field>
              <Field label={t('descAr')}><input value={l.ar} onChange={(e) => setLines(lines.map((x, j) => (j === i ? { ...x, ar: e.target.value } : x)))} /></Field>
              <Field label={t('descEn')}><input dir="ltr" value={l.en} onChange={(e) => setLines(lines.map((x, j) => (j === i ? { ...x, en: e.target.value } : x)))} /></Field>
            </div>
          ))}
          <Field label={t('payLink')}><input dir="ltr" placeholder="https://…gov.ae/…" value={payUrl} onChange={(e) => setPayUrl(e.target.value)} /></Field>
          <div className="row">
            <button className="btn sm" onClick={() => setLines([...lines, { kind: 'service_fee', ar: '', en: '', amount: '' }])}>{t('addLine')}</button>
            <button className="btn sm" disabled={!valid} onClick={() => run(() => api.draftQuote(requestId, parsed.map((l) => ({ kind: l.kind, descriptionAr: l.ar.trim(), descriptionEn: l.en.trim(), amountFils: l.fils as number })), payUrl.trim()))}>{t('saveDraft')}</button>
            {canFin && draft && <button className="btn primary sm" onClick={() => run(() => api.sendQuote(draft.id), t('quoteSent'))}>{t('sendQuote')}</button>}
          </div>
          {draft && <p className="muted small">{draft.items.map((i) => `${t(kLabel[i.kind] ?? 'kSvc')}: ${fmtFils(i.amount_fils)}`).join(' · ')}</p>}
        </div>
      )}
      {canFin && inv && f.gov.total === 0 && (
        <div style={{ marginTop: 8 }}>
          <b className="small">{t('govFeeTitle')}</b> <span className="muted small">{t('govFeeNote')}</span>
          <div className="grid" style={{ gridTemplateColumns: '1fr 2fr', gap: 8 }}>
            <Field label={t('amountAed')}><input dir="ltr" inputMode="decimal" placeholder="350" value={govAmt} onChange={(e) => setGovAmt(e.target.value)} /></Field>
            <Field label={t('payLink')}><input dir="ltr" placeholder="https://…gov.ae/…" value={govUrl} onChange={(e) => setGovUrl(e.target.value)} /></Field>
          </div>
          <button className="btn sm" disabled={!aedToFils(govAmt)} onClick={() => run(() => api.setGovFee(requestId, aedToFils(govAmt) as number, govUrl.trim()))}>{t('addGovFee')}</button>
        </div>
      )}
      {f.gov.total > 0 && (
        <>
          <h3 style={{ marginTop: 14 }}>{t('govTitle')}</h3>
          <p className="muted small">{t('govNote')}</p>
          <dl className="kv"><dt>{t('fullCost')}</dt><dd dir="ltr"><b>{fmtFils(f.totals.total + f.gov.total)}</b> <span className="muted small">({fmtFils(f.totals.total)} + {fmtFils(f.gov.total)})</span></dd><dt>{t('kGov')}</dt><dd dir="ltr">{fmtFils(f.gov.total)}</dd><dt>{t('govVerified')}</dt><dd dir="ltr">{fmtFils(f.gov.verified)}</dd><dt>{t('govRemaining')}</dt><dd dir="ltr">{fmtFils(f.gov.remaining)}</dd></dl>
          {f.gov.payUrl && <p className="small" dir="ltr">{f.gov.payUrl}</p>}
          {f.authorityPayments.map((a) => (
            <div className="file" key={a.id}>
              <span><b dir="ltr">{fmtFils(a.amount_fils)}</b> · <span dir="ltr">{a.reference}</span> · {fmt(a.created_at)} · <span className="badge">{t(a.status === 'verified' ? 'aVerified' : a.status === 'rejected' ? 'aRejected' : 'aReported')}</span>{a.note ? ` · ${a.note}` : ''}</span>
              {canFin && a.status === 'reported' && (
                <span className="row">
                  <button className="btn primary sm" onClick={() => run(() => api.verifyAuthority(a.id))}>{t('verifyGov')}</button>
                  <button className="btn sm danger" onClick={() => { const r = window.prompt(t('govRejectPrompt'))?.trim(); if (r) void run(() => api.rejectAuthority(a.id, r)) }}>{t('rejectGov')}</button>
                </span>
              )}
            </div>
          ))}
        </>
      )}
      <GovStages requestId={requestId} f={f} canFin={canFin} canManageLinks={role === 'owner' || role === 'manager'} run={run} setPreview={setPreview} setMsg={(text) => setMsg({ ok: false, text })} />
      {canFin && inv && <button className="btn sm danger" style={{ marginTop: 8 }} onClick={() => { const r = window.prompt(t('cancelReason'))?.trim(); if (r && r.length >= 10) void run(() => api.cancelInvoice(inv.id, r)) }}>{t('cancelInvoice')}</button>}
      {canFin && voided && <p className="small"><button className="btn sm primary" style={{ marginTop: 8 }} onClick={() => void run(() => api.reissueInvoice(voided.id))}>{t('reissue')}</button> <span className="muted">{t('reissueHint')}</span></p>}

      {inv && (
        <>
          <h3 style={{ marginTop: 14 }}>{t('payments')}</h3>
          {f.payments.length === 0 && <p className="muted small">—</p>}
          {f.payments.map((p: FinPayment) => (
            <div className="file" key={p.id}>
              <span><b dir="ltr">{p.kind === 'refund' ? '−' : ''}{fmtFils(p.amount_fils)}</b> <span className={`badge ${p.status === 'approved' ? 'b-completed' : p.status === 'rejected' ? 'b-rejected' : 'b-needs_documents'}`}>{p.kind === 'refund' ? t('refundTitle') : t(pLabel[p.status] ?? 'pPending')}</span><br />
                <span className="muted small">{p.method} · <span dir="ltr">{p.reference ?? '—'}</span> · {fmt(p.created_at)} · {p.created_by_kind === 'customer' ? t('byCustomer') : t('byStaff')}{p.decision_note ? ` · ${p.decision_note}` : ''}{p.reason ? ` · ${p.reason}` : ''}</span></span>
              {canFin && p.kind === 'payment' && p.status === 'pending_verification' && (
                <span className="row">
                  {p.proof_file_id && <button className="btn sm" onClick={async () => { try { const b = await api.proofBlob(p.id); setPreview({ url: URL.createObjectURL(b), mime: b.type, name: 'proof' }) } catch (e) { setMsg({ ok: false, text: t(errKey(e)) }) } }}>{t('viewProof')}</button>}
                  <button className="btn primary sm" onClick={() => run(() => api.approvePayment(p.id))}>{t('approveP')}</button>
                  <button className="btn sm danger" onClick={() => { const r = window.prompt(t('rejectPrompt'))?.trim(); if (r) void run(() => api.rejectPayment(p.id, r)) }}>{t('rejectP')}</button>
                </span>
              )}
            </div>
          ))}
          {canFin && (
            <div style={{ marginTop: 8 }}>
              <b className="small">{t('recordPay')}</b>
              <div className="grid" style={{ gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
                <Field label={t('amountAed')}><input dir="ltr" inputMode="decimal" placeholder="500" value={payAmt} onChange={(e) => setPayAmt(e.target.value)} /></Field>
                <Field label={t('method')}><select value={payMethod} onChange={(e) => setPayMethod(e.target.value)}><option value="cash">{t('mCash')}</option><option value="bank_transfer">{t('mBank')}</option><option value="other">{t('mOther')}</option></select></Field>
                <Field label={t('refLabel')}><input dir="ltr" value={payRef} onChange={(e) => setPayRef(e.target.value)} /></Field>
              </div>
              <button className="btn sm" disabled={!aedToFils(payAmt)} onClick={() => run(async () => { await api.recordPayment(requestId, { amountFils: aedToFils(payAmt) as number, method: payMethod, reference: payRef.trim() || undefined }); setPayAmt(''); setPayRef('') })}>{t('recordPay')}</button>
            </div>
          )}
          {f.credit.unallocated !== 0 && <p className="small"><b>{t('creditBal')}:</b> <span dir="ltr">{fmtFils(f.credit.unallocated)}</span> <span className="muted">({t('creditNote2')})</span></p>}
          {canFin && paymentsOnly.some((p) => p.status === 'approved') && (
            <div style={{ marginTop: 10 }}>
              <b className="small">{t('refundTitle')}</b>
              <div className="row"><input dir="ltr" inputMode="decimal" placeholder="100" aria-label={t('amountAed')} value={refAmt} onChange={(e) => setRefAmt(e.target.value)} />
                <select aria-label={t('resolution')} value={refRes} onChange={(e) => setRefRes(e.target.value as 'to_customer' | 'to_credit')}><option value="to_customer">{t('toCustomer')}</option><option value="to_credit">{t('toCredit')}</option></select>
                <button className="btn sm" disabled={!aedToFils(refAmt)} onClick={() => { const r = window.prompt(t('refundReason'))?.trim(); if (r && r.length >= 10) void run(async () => { await api.requestRefund(requestId, { amountFils: aedToFils(refAmt) as number, reason: r, resolution: refRes }); setRefAmt('') }) }}>{t('refundBtn')}</button></div>
            </div>
          )}
          {f.refundRequests.map((q) => (
            <div className="file" key={q.id}>
              <span><b dir="ltr">{fmtFils(q.amount_fils)}</b> · {t(q.resolution === 'to_credit' ? 'toCredit' : 'toCustomer')} · <span className="badge">{t(('rr_' + q.status) as Key)}</span><br /><span className="muted small">{q.reason}{q.execution_ref ? ` · ${q.execution_ref}` : ''}</span></span>
              <span className="row">
                {canRefund && q.status === 'requested' && <><button className="btn primary sm" onClick={() => run(() => api.approveRefund(q.id))}>{t('approveP')}</button><button className="btn sm danger" onClick={() => { const r = window.prompt(t('rejectPrompt'))?.trim(); if (r) void run(() => api.rejectRefund(q.id, r)) }}>{t('rejectP')}</button></>}
                {canFin && q.status === 'approved' && <button className="btn primary sm" onClick={() => { const r = q.resolution === 'to_customer' ? window.prompt(t('payoutRef'))?.trim() : ''; if (r !== undefined && (q.resolution === 'to_credit' || (r && r.length >= 4))) void run(() => api.executeRefund(q.id, r ?? '')) }}>{t('executeRefund')}</button>}
              </span>
            </div>
          ))}
          {canFin && (
            <button className="btn sm" style={{ marginTop: 8 }} onClick={async () => { try { const c = await api.cancellation(requestId); setMsg({ ok: true, text: `${t('cxlCompany')}: ${fmtFils(c.companyFee.allocated)} · ${t('cxlEarned')}: ${fmtFils(c.companyFee.earned)} (${c.companyFee.retainedPercent}%) · ${t('cxlRefundable')}: ${fmtFils(c.companyFee.refundable)} · ${t('cxlGov')}: ${fmtFils(c.governmentFee.paidToAuthorityVerified)}${c.policyApproved ? '' : ' · ' + t('cxlNoPolicy')}` }) } catch (e) { setMsg({ ok: false, text: t(errKey(e)) }) } }}>{t('cxlBtn')}</button>
          )}
        </>
      )}

      {f.documents.length > 0 && (
        <>
          <h3 style={{ marginTop: 14 }}>{t('documentsFin')}</h3>
          {f.documents.map((d) => (
            <div className="file" key={d.id}>
              <span>{t(dLabel[d.doc_type] ?? 'dQuote')} · <span dir="ltr">{d.number}</span> · <span dir="ltr">{fmtFils(d.total_fils)}</span> {d.status === 'void' && <span className="badge b-rejected">{t('voidDoc')}</span>}</span>
              <button className="btn sm" onClick={() => void openDocument(setPreview, d)}>{t('view')}</button>
            </div>
          ))}
        </>
      )}
      <span hidden>{shortId(requestId)}</span>
    </Card>
  )
}

export function PaymentsQueue({ go }: { go: (h: string) => void }) {
  const { t, lang, fmt } = useI18n()
  const { data, loading, reload } = useAsync(() => api.paymentQueue(), [], { refreshMs: 30000 })
  const [msg, setMsg] = useState<string | null>(null)
  const [preview, setPreview] = useState<{ url: string; mime: string; name: string } | null>(null)
  const act = async (fn: () => Promise<unknown>) => { setMsg(null); try { await fn(); reload() } catch (e) { setMsg(t(errKey(e))); reload() } }
  return (
    <>
      <h1>{t('paymentsQueue')}</h1>
      <div className="msg bad">{t('finTest')}</div>
      {msg && <div className="msg">{msg}</div>}
      {loading && !data ? <p className="muted">{t('loading')}</p> : !data?.length ? <div className="empty">{t('queueEmpty')}</div> : (
        <div className="list">
          {data.map((p) => (
            <div key={p.id} className="item" style={{ cursor: 'default' }}>
              <span className="title">{p.title?.[lang] ?? '—'} · <span dir="ltr">{fmtFils(p.amount_fils)}</span></span>
              <span className="tag">{p.method}</span>
              <span className="meta"><span>{p.customer}</span><span dir="ltr">{p.reference ?? '—'}</span><span>{fmt(p.createdAt)}</span><span>{p.createdBy === 'customer' ? t('byCustomer') : t('byStaff')}</span></span>
              <span className="row" style={{ gridColumn: '1 / -1' }}>
                {p.hasProof && <button className="btn sm" onClick={async () => { try { const b = await api.proofBlob(p.id); setPreview({ url: URL.createObjectURL(b), mime: b.type, name: 'proof' }) } catch (e) { setMsg(t(errKey(e))) } }}>{t('viewProof')}</button>}
                <button className="btn primary sm" onClick={() => act(() => api.approvePayment(p.id))}>{t('approveP')}</button>
                <button className="btn sm danger" onClick={() => { const r = window.prompt(t('rejectPrompt'))?.trim(); if (r) void act(() => api.rejectPayment(p.id, r)) }}>{t('rejectP')}</button>
                <button className="btn sm" onClick={() => go(`#/requests/${p.requestId}`)}>{t('openRequest')}</button>
              </span>
            </div>
          ))}
        </div>
      )}
      {preview && (
        <div className="preview" role="dialog" aria-modal="true" onClick={() => { URL.revokeObjectURL(preview.url); setPreview(null) }}>
          <div className="box" onClick={(e) => e.stopPropagation()}>
            <header><b dir="ltr">{preview.name}</b><button className="btn sm" onClick={() => { URL.revokeObjectURL(preview.url); setPreview(null) }}>{t('back')}</button></header>
            {preview.mime.startsWith('image/') ? <img src={preview.url} alt={preview.name} /> : <iframe src={preview.url} title={preview.name} />}
          </div>
        </div>
      )}
    </>
  )
}

/** Our fixed fee and the outside fees for this transaction, as the customer saw them; each total can become a quote line. */
function PriceGuide({ p, add }: { p?: Pricing; add: (l: { kind: QuoteLine['kind']; ar: string; en: string; amount: string }) => void }) {
  const { t, lang } = useI18n()
  if (!p) return <p className="muted small">{t('noPriceGuide')}</p>
  return (
    <div className="msg" style={{ margin: '6px 0 10px' }}>
      <b className="small">{t('priceGuide')}</b>
      {p.quoteOnly && <div className="small">{lang === 'ar'
        ? <>تحصيل ديون — عرض يدوي فقط، لا فاتورة تلقائية: من <b dir="ltr">AED {p.quoteOnly.fromAed.toLocaleString('en-US')}</b> مقدماً (يؤكد الفريق المبلغ) + {Math.round(p.quoteOnly.awardedRate * 100)}% من المبلغ المحكوم به فقط. أدخل المبلغ المؤكد يدوياً كبند في عرض السعر.</>
        : <>Debt collection — manual quote only, no automatic invoice: from <b dir="ltr">AED {p.quoteOnly.fromAed.toLocaleString('en-US')}</b> upfront (team confirms the amount) + {Math.round(p.quoteOnly.awardedRate * 100)}% of the awarded amount only. Enter the confirmed amount by hand as a quote line.</>}</div>}
      {p.fee !== null && <div className="row small" style={{ justifyContent: 'space-between' }}><span>{t('ourFixedFee')}: <b dir="ltr">AED {p.fee.toLocaleString('en-US')}</b></span>
        <button className="btn sm" onClick={() => add({ kind: 'service_fee', ar: 'أتعاب الشركة', en: 'Company fee', amount: String(p.fee) })}>{t('addAsLine')}</button></div>}
      {p.gov && (!p.gov.lump || p.fee === null) && <>
        <div className="small muted">{p.gov.title[lang]}</div>
        {p.gov.totals.map((x, i) => { const ours = p.fee === null ? p.ours[i] ?? null : null; return <div key={i} className="row small" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}><span>{x[lang]}: {x.aed===null?<b>{lang==='ar'?'يُؤكد بعرض الجهة':'Confirmed by authority quote'}</b>:<b dir="ltr">AED {x.aed.toLocaleString('en-US')}</b>}{ours != null && <> · {t('ourEstimatedFee')}: <b dir="ltr">AED {ours.toLocaleString('en-US')}</b></>}</span>
          {!p.gov!.lump && <span className="row" style={{ gap: 6 }}>{x.aed!==null&&<button className="btn sm" onClick={() => add({ kind: 'government_fee', ar: `${p.gov!.title.ar} — ${x.ar}`.slice(0, 200), en: `${p.gov!.title.en} — ${x.en}`.slice(0, 200), amount: String(x.aed) })}>{t('addAsLine')}</button>}
          {ours != null && <button className="btn sm" onClick={() => add({ kind: 'service_fee', ar: 'أتعاب الشركة', en: 'Company fee', amount: String(ours) })}>{t('addOurFee')}</button>}</span>}</div> })}
        <div className="small muted">{p.gov.note[lang]}</div>
      </>}
    </div>
  )
}

/** Government fees in stages (owner, 11 Dec 2026): add each authority payment with its link; the customer uploads the receipt; verify it here. */
function GovStages({ requestId, f, canFin, canManageLinks, run, setPreview, setMsg }: { requestId: string; f: Finance; canFin: boolean; canManageLinks: boolean; run: (fn: () => Promise<unknown>) => Promise<unknown>; setPreview: (p: { url: string; mime: string; name: string }) => void; setMsg: (m: string) => void }) {
  const { t, lang } = useI18n()
  const [ar, setAr] = useState(''), [en, setEn] = useState(''), [amt, setAmt] = useState(''), [url, setUrl] = useState(''), [fee, setFee] = useState(f.companyPayUrl ?? '')
  const live = f.govStages.filter((g) => g.status !== 'cancelled')
  const st = (s: GovStage['status']) => t(s === 'verified' ? 'aVerified' : s === 'rejected' ? 'aRejected' : s === 'reported' ? 'aReported' : 'stageDue')
  return (
    <div role="group" aria-label={t('govStagesTitle')} style={{ marginTop: 14 }}>
      <h3>{t('govStagesTitle')}</h3>
      <p className="muted small">{t('govStagesNote')}</p>
      {live.map((g) => (
        <div className="file" key={g.id}>
          <span><b>{lang === 'ar' ? g.label_ar : g.label_en}</b> · <b dir="ltr">{fmtFils(g.amount_fils)}</b> · <span className="badge">{st(g.status)}</span>{g.note ? ` · ${g.note}` : ''}{g.pay_url && <span className="muted small" dir="ltr"> · {g.pay_url}</span>}</span>
          <span className="row">
            {g.proof_file_id && <button className="btn sm" onClick={async () => { try { const b = await api.govStageProof(g.id); setPreview({ url: URL.createObjectURL(b), mime: b.type, name: 'receipt' }) } catch (e) { setMsg(String((e as Error).message)) } }}>{t('viewReceipt')}</button>}
            {canFin && g.status === 'reported' && <>
              <button className="btn primary sm" onClick={() => run(() => api.decideGovStage(g.id, 'verify'))}>{t('verifyGov')}</button>
              <button className="btn sm danger" onClick={() => { const r = window.prompt(t('govRejectPrompt'))?.trim(); if (r) void run(() => api.decideGovStage(g.id, 'reject', r)) }}>{t('rejectGov')}</button>
            </>}
            {canFin && (g.status === 'due' || g.status === 'rejected') && <>
              {canManageLinks && <button className="btn sm" onClick={() => { const u = window.prompt(t('stageLink'), g.pay_url ?? '')?.trim(); if (u) void run(() => api.setGovStageLink(g.id, u)) }}>{t('changeLink')}</button>}
              <button className="btn sm danger" onClick={() => { if (window.confirm(t('cancelStage'))) void run(() => api.cancelGovStage(g.id)) }}>{t('cancelStage')}</button>
            </>}
          </span>
        </div>
      ))}
      {canManageLinks && (
        <div className="grid" style={{ gridTemplateColumns: '2fr 2fr 1fr 3fr auto', gap: 8, alignItems: 'end', marginTop: 8 }}>
          <Field label={t('stageAr')}><input value={ar} onChange={(e) => setAr(e.target.value)} placeholder="حجز الاسم التجاري" /></Field>
          <Field label={t('stageEn')}><input dir="ltr" value={en} onChange={(e) => setEn(e.target.value)} placeholder="Trade name reservation" /></Field>
          <Field label={t('amountAed')}><input dir="ltr" inputMode="decimal" value={amt} onChange={(e) => setAmt(e.target.value)} placeholder="620" /></Field>
          <Field label={t('stageLink')}><input dir="ltr" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://…gov.ae/…" /></Field>
          <button className="btn primary sm" disabled={!ar.trim() || !aedToFils(amt)} onClick={() => void run(() => api.addGovStage(requestId, { labelAr: ar.trim(), labelEn: en.trim() || ar.trim(), amountFils: aedToFils(amt) as number, payUrl: url.trim() })).then(() => { setAr(''); setEn(''); setAmt(''); setUrl('') })}>{t('addStage')}</button>
        </div>
      )}
      {canFin && (
        <div className="row" style={{ gap: 8, alignItems: 'end', marginTop: 10 }}>
          <Field label={t('companyPayLink')}><input dir="ltr" value={fee} onChange={(e) => setFee(e.target.value)} placeholder="https://…" /></Field>
          <button className="btn sm" onClick={() => void run(() => api.setCompanyPayUrl(requestId, fee.trim()))}>{t('save')}</button>
        </div>
      )}
    </div>
  )
}
