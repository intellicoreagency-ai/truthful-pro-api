import { useState } from 'react'
import { api, type CustomerDetail } from './api'
import { useI18n } from './i18n'
import { Card, Field, shortId } from './ui'

/**
 * Manager sender for journey steps with no automatic in-app event: step 06
 * (verification_code — the manager enters a code already issued to the customer,
 * e.g. read out by phone; no email-code login flow exists) and steps 24-34
 * (appointments, inquiries, consultations, prepare/next-steps, draft, booking,
 * follow-up, thank-you). Posts to POST /staff/v1/customers/:uid/journey-email
 * (owner/manager only on the server); required event fields are validated here
 * and again server-side (missing_params). Steps 31/33/34 also auto-send from
 * real events (draft saved, receipt acknowledged) — this panel is the manual path.
 */
export const JOURNEY_STEPS = [
  { n: 24, kind: 'appointment_booked', ar: 'تم حجز موعدك', en: 'Appointment booked', fields: ['reference', 'appointment_at'] },
  { n: 25, kind: 'appointment_reminder', ar: 'تذكير بموعدك', en: 'Appointment reminder', fields: ['reference', 'appointment_at'] },
  { n: 26, kind: 'inquiry_received', ar: 'وصلنا استفسارك', en: 'Inquiry received', fields: ['reference', 'question'] },
  { n: 27, kind: 'inquiry_reply', ar: 'ردّنا على استفسارك', en: 'Inquiry reply', fields: ['reference', 'question', 'reply'] },
  { n: 28, kind: 'consultation_confirmed', ar: 'تم تأكيد استشارتك', en: 'Consultation confirmed', fields: ['reference', 'consultation_at'] },
  { n: 29, kind: 'prepare_documents', ar: 'حضّر مستنداتك', en: 'Prepare your documents', fields: [] },
  { n: 30, kind: 'next_steps', ar: 'كيف نكمل معاملتك', en: 'Next steps', fields: ['reference', 'transaction_name'] },
  { n: 31, kind: 'draft_saved', ar: 'طلبك محفوظ', en: 'Draft saved', fields: ['saved_date', 'transaction_name'] },
  { n: 32, kind: 'book_appointment', ar: 'احجز موعدًا', en: 'Book an appointment', fields: [] },
  { n: 33, kind: 'followup_completed', ar: 'هل اكتملت معاملتك؟', en: 'Completion follow-up', fields: [] },
  { n: 34, kind: 'thank_you', ar: 'سعدنا بخدمتك', en: 'Thank you', fields: [] },
] as const

const FIELD_LABEL: Record<string, [string, string]> = {
  code: ['رمز التحقق (أُصدر للعميل مسبقًا)', 'Verification code (already issued to the customer)'],
  reference: ['المرجع', 'Reference'],
  appointment_at: ['تاريخ ووقت الموعد، من 12 إلى 2 (توقيت دبي)', 'Appointment date and time, 12:00-14:00 (Dubai)'],
  consultation_at: ['تاريخ ووقت الاستشارة (توقيت دبي)', 'Consultation date and time (Dubai)'],
  question: ['سؤال العميل', 'Customer question'],
  reply: ['نص الرد الذي يصل للعميل', 'Reply text the customer receives'],
  transaction_name: ['اسم المعاملة', 'Transaction name'],
  saved_date: ['تاريخ الحفظ', 'Saved date'],
}

/** Params for the endpoint, or the list of missing required fields. Pure, for tests. */
export function journeyParams(kind: string, values: Record<string, string>, requestId?: string): { params: Record<string, string>; missing: string[] } {
  const step = JOURNEY_STEPS.find((s) => s.kind === kind)
  const params: Record<string, string> = {}
  for (const f of step?.fields ?? []) if (values[f]?.trim()) params[f] = values[f]!.trim()
  if (params.consultation_at) { params.appointment_at = params.consultation_at; delete params.consultation_at }
  if (requestId) { params.request_id = requestId; if (kind === 'draft_saved') params.draft_id = requestId }
  // Carry the reference in the button link so the app routes it (appointment/inquiry/consultation).
  const linkKey = kind.startsWith('appointment') ? 'appointment_id' : kind.startsWith('inquiry') ? 'inquiry_id' : kind.startsWith('consultation') ? 'consultation_id' : null
  if (linkKey && params.reference) params[linkKey] = params.reference
  const missing = (step?.fields ?? []).filter((f) => !values[f]?.trim())
  return { params, missing }
}

export function JourneyEmailPanel({ customerId, requests }: { customerId: string; requests: CustomerDetail['requests'] }) {
  const { lang } = useI18n()
  const ar = lang === 'ar'
  const [kind, setKind] = useState<string>('appointment_booked')
  const [requestId, setRequestId] = useState('')
  const [values, setValues] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const step = JOURNEY_STEPS.find((s) => s.kind === kind)!
  const pickRequest = (id: string) => {
    setRequestId(id)
    const r = requests.find((x) => x.id === id)
    if (r) setValues((v) => ({ ...v, reference: v.reference || shortId(r.id).toUpperCase(), transaction_name: v.transaction_name || (r.title?.[lang] ?? '') }))
  }
  const send = async () => {
    const { params, missing } = journeyParams(kind, values, requestId || undefined)
    if (missing.length) { setMsg((ar ? 'حقول مطلوبة ناقصة: ' : 'Missing required fields: ') + missing.map((f) => FIELD_LABEL[f]?.[ar ? 0 : 1] ?? f).join('، ')); return }
    setBusy(true); setMsg('')
    try {
      await api.journeyEmail(customerId, kind, params)
      setMsg(ar ? `وُضع البريد ${step.n} في قائمة الإرسال إلى بريد العميل المؤكّد.` : `Email ${step.n} queued for the customer's confirmed email address.`)
    } catch (e) {
      const m = e instanceof Error ? e.message : 'error'
      setMsg(m.includes('email_not_confirmed')
        ? (ar ? 'لم يُرسل: بريد العميل غير مؤكّد بعد، فلن يصله البريد. اطلب منه تأكيد بريده أولًا.' : 'Not sent: the customer has not confirmed their email address yet, so this email would not reach them. Ask them to confirm it first.')
        : (ar ? 'تعذّر الإرسال: ' : 'Could not send: ') + m)
    } finally { setBusy(false) }
  }
  return (
    <Card title={ar ? 'إرسال بريد من رحلة العميل (٢٤–٣٤)' : 'Send a journey email (24–34)'}>
      <p className="muted small">{ar
        ? 'للمواعيد والاستفسارات والاستشارات وغيرها مما لا حدث تلقائي له في التطبيق. يصل البريد فقط إلى بريد مؤكّد.'
        : 'For appointments, inquiries, consultations and other steps with no automatic in-app event. Delivered only to a confirmed email address.'}</p>
      <Field label={ar ? 'البريد' : 'Email step'}>
        <select value={kind} onChange={(e) => { setKind(e.target.value); setMsg('') }}>
          {JOURNEY_STEPS.map((s) => <option key={s.kind} value={s.kind}>{s.n} — {ar ? s.ar : s.en}</option>)}
        </select>
      </Field>
      {requests.length > 0 && (
        <Field label={ar ? 'معاملة مرتبطة (اختياري)' : 'Linked request (optional)'}>
          <select value={requestId} onChange={(e) => pickRequest(e.target.value)}>
            <option value="">{ar ? 'بدون معاملة' : 'No request'}</option>
            {requests.map((r) => <option key={r.id} value={r.id}>{r.title?.[lang] ?? '—'} · #{shortId(r.id)}</option>)}
          </select>
        </Field>
      )}
      {step.fields.map((f) => (
        <Field key={f} label={FIELD_LABEL[f]?.[ar ? 0 : 1] ?? f}>
          {f === 'question' || f === 'reply' ? <textarea rows={f === 'reply' ? 5 : 2} maxLength={2000} value={values[f] ?? ''} onChange={(e) => setValues((v) => ({ ...v, [f]: e.target.value }))} /> : <input value={values[f] ?? ''} dir={f === 'reference' || f === 'saved_date' ? 'ltr' : undefined}
            type={f === 'saved_date' ? 'date' : f.endsWith('_at') ? 'datetime-local' : 'text'}
            onChange={(e) => setValues((v) => ({ ...v, [f]: e.target.value }))} />}
        </Field>
      ))}
      <button className="btn primary" disabled={busy} onClick={() => void send()}>
        {busy ? (ar ? 'جارٍ الإرسال…' : 'Sending…') : (ar ? 'إرسال البريد' : 'Send email')}
      </button>
      {msg && <p className="muted" role="status">{msg}</p>}
    </Card>
  )
}
