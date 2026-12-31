// Truthful email journey: 36 steps. Only the Arabic Brevo templates exist (IDs 679, 685 … 889).
// Template order inside each step is ar, en, fr, ru, zh, ur (the upload manifest order).
export const EMAIL_LANGS = ['ar', 'en', 'fr', 'ru', 'zh', 'ur'] as const
export type EmailLang = (typeof EMAIL_LANGS)[number]

export const EMAIL_JOURNEY = [
  { n: 1, kind: 'welcome', params: ['app_download_url', 'confirm_url'] },
  { n: 2, kind: 'confirm_email', params: ['confirm_url'] },
  { n: 3, kind: 'confirm_reminder', params: ['confirm_url'] },
  { n: 4, kind: 'confirmed', params: ['companies_url', 'new_request_url'] },
  { n: 5, kind: 'how_to_use', params: ['new_request_url'] },
  { n: 6, kind: 'verification_code', params: ['code', 'companies_url', 'individuals_url', 'residents_url'] },
  { n: 7, kind: 'password_reset', params: ['code'] },
  { n: 8, kind: 'email_change_alert', params: ['new_email'] },
  { n: 9, kind: 'request_received', params: ['reference', 'request_url', 'transaction_name'] },
  { n: 10, kind: 'documents_needed', params: ['documents', 'documents_url', 'request_url'] },
  { n: 11, kind: 'documents_received', params: ['reference', 'request_url', 'transaction_name'] },
  { n: 12, kind: 'quote_sent', params: ['amount', 'quote_url', 'reference', 'transaction_name'] },
  { n: 13, kind: 'government_fees', params: ['amount', 'gov_payment_url', 'reference', 'transaction_name'] },
  { n: 14, kind: 'invoice', params: ['amount', 'invoice_pdf_url', 'invoice_url', 'reference', 'transaction_name'] },
  { n: 15, kind: 'payment_reminder', params: ['amount', 'invoice_url', 'reference', 'transaction_name'] },
  { n: 16, kind: 'receipt_rejected', params: ['receipt_url', 'reference', 'transaction_name'] },
  { n: 17, kind: 'payment_received', params: ['amount', 'reference', 'request_url', 'transaction_name'] },
  { n: 18, kind: 'under_review', params: ['reference', 'request_url', 'transaction_name'] },
  { n: 19, kind: 'submitted', params: ['reference', 'request_url', 'transaction_name'] },
  { n: 20, kind: 'status_update', params: ['reference', 'request_url', 'transaction_name'] },
  { n: 21, kind: 'completed', params: ['document_url', 'reference', 'transaction_name'] },
  { n: 22, kind: 'review_request', params: ['reference', 'review_url', 'transaction_name'] },
  { n: 23, kind: 'renewal_reminder', params: ['expiry_date', 'reference', 'renewal_url', 'transaction_name'] },
  { n: 24, kind: 'appointment_booked', params: ['appointment_day', 'appointment_month', 'appointment_url', 'calendar_url', 'reference', 'time'] },
  { n: 25, kind: 'appointment_reminder', params: ['appointment_confirm_url', 'appointment_day', 'appointment_month', 'appointment_url', 'reference', 'time'] },
  { n: 26, kind: 'inquiry_received', params: ['inquiry_add_url', 'inquiry_url', 'question', 'reference'] },
  { n: 27, kind: 'inquiry_reply', params: ['inquiry_reply_url', 'inquiry_url', 'question', 'reference', 'reply'] },
  { n: 28, kind: 'consultation_confirmed', params: ['appointment_day', 'appointment_month', 'calendar_url', 'consultation_join_url', 'consultation_url', 'reference', 'time'] },
  { n: 29, kind: 'prepare_documents', params: ['checklist_url', 'documents_url'] },
  { n: 30, kind: 'next_steps', params: ['reference', 'request_url', 'transaction_name'] },
  { n: 31, kind: 'draft_saved', params: ['draft_url', 'saved_date', 'transaction_name'] },
  { n: 32, kind: 'book_appointment', params: ['booking_url'] },
  { n: 33, kind: 'followup_completed', params: ['followup_help_url', 'followup_yes_url', 'request_url'] },
  { n: 34, kind: 'thank_you', params: ['booking_url', 'new_request_url'] },
  // Government-fee receipt: 35 only after the customer uploads/reports it; 36 only after staff verify it.
  { n: 35, kind: 'gov_receipt_verifying', params: ['amount', 'reference', 'request_url', 'stage_name', 'transaction_name'] },
  { n: 36, kind: 'gov_receipt_verified', params: ['amount', 'reference', 'request_url', 'stage_name', 'transaction_name'] },
] as const

export type JourneyKind34 = (typeof EMAIL_JOURNEY)[number]['kind']
export const JOURNEY_KINDS = EMAIL_JOURNEY.map((x) => x.kind) as JourneyKind34[]
export const isJourneyKind = (v: unknown): v is JourneyKind34 =>
  typeof v === 'string' && (JOURNEY_KINDS as string[]).includes(v)

/** Brevo template id from the built-in 679-894 map (36 steps x 6 languages, ar,en,fr,ru,zh,ur).
 *  An EMAIL_TEMPLATES override is honoured ONLY when it names exactly that step+language's
 *  current id: a stale override left in production config (old template ids, or an id from a
 *  different step/language block) must never shadow the current journey, so anything else
 *  falls back to the built-in id. enabled=false (EMAIL_JOURNEY_TEMPLATES=off) forces the
 *  built-in HTML fallback in mail.ts — the one-switch rollback. */
export function journeyTemplateId(overrideJson: string | undefined, kind: JourneyKind34, lang?: string, enabled = true): number {
  if (!enabled) return NaN
  const l: EmailLang = (EMAIL_LANGS as readonly string[]).includes(lang ?? '') ? (lang as EmailLang) : 'ar'
  if (l !== 'ar') return NaN // only Arabic templates exist in Brevo; other languages use the built-in HTML in mail.ts
  const step = EMAIL_JOURNEY.find((x) => x.kind === kind)!
  const expected = 679 + (step.n - 1) * 6 + EMAIL_LANGS.indexOf(l)
  try {
    const t = (JSON.parse(overrideJson ?? '{}') as Record<string, Record<string, number>>)[kind]
    if (Number(t?.[l]) === expected) return expected
  } catch { /* bad JSON: use the built-in map */ }
  return expected
}

export type JourneyEnv = { APP_URL?: string; APP_DOWNLOAD_URL?: string; REVIEW_URL?: string; BOOKING_URL?: string }
export type JourneyData = Record<string, string | boolean | undefined>

// Params that must come from the real event; inventing them would send a broken or wrong email.
const EVENT_ONLY = new Set(['confirm_url', 'code', 'new_email', 'gov_payment_url', 'amount', 'expiry_date', 'appointment_day', 'appointment_month', 'time', 'reference', 'transaction_name', 'documents', 'saved_date', 'stage_name', 'question', 'reply'])

/** Fills every template param for a step: event data wins, app/website URLs are derived from the
 *  request/appointment/inquiry id so each button lands on that customer's own journey stage.
 *  Returns the params plus any event-only params still missing (caller must not send then). */
export function buildJourneyParams(env: JourneyEnv, kind: JourneyKind34, data: JourneyData = {}): { params: Record<string, string | boolean>; missing: string[] } {
  const base = (env.APP_URL ?? 'https://app.truthfulclearance.com').replace(/\/$/, '')
  const q = (pairs: Record<string, string | undefined>) => {
    const s = Object.entries(pairs).filter(([, v]) => v).map(([k, v]) => `${k}=${encodeURIComponent(v as string)}`).join('&')
    return s ? `${base}/?${s}` : `${base}/`
  }
  const req = typeof data.request_id === 'string' ? data.request_id : undefined
  const defaults: Record<string, string> = {
    app_url: `${base}/`,
    app_download_url: env.APP_DOWNLOAD_URL ?? `${base}/`,
    companies_url: q({ services: 'companies' }),
    individuals_url: q({ services: 'individuals' }),
    residents_url: q({ services: 'residents' }),
    new_request_url: q({ new: '1' }),
    request_url: q({ request: req }),
    documents_url: q({ request: req, documents: '1' }),
    quote_url: q({ request: req, quote: '1' }),
    invoice_url: q({ invoice: typeof data.invoice_id === 'string' ? data.invoice_id : req }),
    receipt_url: q({ request: req, documents: '1' }),
    document_url: q({ request: req, documents: '1' }),
    review_url: env.REVIEW_URL ?? q({ request: req, review: '1' }),
    renewal_url: q({ request: req, renewal: '1' }),
    appointment_url: q({ appointment: typeof data.appointment_id === 'string' ? data.appointment_id : req }),
    appointment_confirm_url: q({ appointment: typeof data.appointment_id === 'string' ? data.appointment_id : req, confirm: '1' }),
    calendar_url: q({ appointment: typeof data.appointment_id === 'string' ? data.appointment_id : req, calendar: '1' }),
    inquiry_url: q({ inquiry: typeof data.inquiry_id === 'string' ? data.inquiry_id : req }),
    inquiry_add_url: q({ inquiry: typeof data.inquiry_id === 'string' ? data.inquiry_id : req, add: '1' }),
    inquiry_reply_url: q({ inquiry: typeof data.inquiry_id === 'string' ? data.inquiry_id : req, reply: '1' }),
    consultation_url: q({ consultation: typeof data.consultation_id === 'string' ? data.consultation_id : req }),
    consultation_join_url: q({ consultation: typeof data.consultation_id === 'string' ? data.consultation_id : req, join: '1' }),
    checklist_url: q({ request: req, checklist: '1' }),
    draft_url: q({ draft: typeof data.draft_id === 'string' ? data.draft_id : req }),
    booking_url: env.BOOKING_URL ?? 'https://truthfulclearance.com/book',
    followup_yes_url: q({ request: req, followup: 'yes' }),
    followup_help_url: q({ request: req, followup: 'help' }),
  }
  defaults.invoice_pdf_url = defaults.invoice_url!
  const params: Record<string, string | boolean> = { ...defaults }
  for (const [k, v] of Object.entries(data)) if (v !== undefined && v !== '') params[k] = v
  // Button destinations are always derived here, never supplied by a caller (e.g. a manual
  // manager send): a hand-typed *_url must not replace the customer's own journey link.
  // Event-only links with no derived default (confirm_url, gov_payment_url) keep their value.
  for (const [k, v] of Object.entries(defaults)) params[k] = v
  const step = EMAIL_JOURNEY.find((x) => x.kind === kind)!
  const missing: string[] = []
  for (const p of step.params) {
    if (params[p] === undefined || params[p] === '') {
      if (EVENT_ONLY.has(p)) missing.push(p)
      else params[p] = '—'
    }
  }
  return { params, missing }
}

export const JOURNEY_LABELS: Record<JourneyKind34, [string, string]> = {
  welcome: ['أهلًا بك في تروثفل', 'Welcome to Truthful'],
  confirm_email: ['أكّد بريدك الإلكتروني', 'Confirm your email'],
  confirm_reminder: ['تذكير: أكّد بريدك', 'Reminder: confirm your email'],
  confirmed: ['تم تأكيد حسابك', 'Your account is confirmed'],
  how_to_use: ['كيف تستخدم التطبيق', 'How to use the app'],
  verification_code: ['رمز التحقق', 'Your verification code'],
  password_reset: ['إعادة تعيين كلمة المرور', 'Reset your password'],
  email_change_alert: ['تنبيه تغيير البريد', 'Email change alert'],
  request_received: ['تم استلام طلبك', 'We received your request'],
  documents_needed: ['مستندات مطلوبة', 'Documents required'],
  documents_received: ['تم استلام مستنداتك', 'We received your documents'],
  quote_sent: ['عرض السعر', 'Your quotation'],
  government_fees: ['رابط الرسوم الحكومية', 'Government fees payment link'],
  invoice: ['الفاتورة', 'Your invoice'],
  payment_reminder: ['تذكير الدفع', 'Payment reminder'],
  receipt_rejected: ['إيصال غير مقبول', 'Receipt not accepted'],
  payment_received: ['تم استلام دفعتك', 'Payment received'],
  under_review: ['معاملتك قيد المراجعة', 'Your transaction is under review'],
  submitted: ['تم تقديم معاملتك', 'Your transaction was submitted'],
  status_update: ['تحديث حالة معاملتك', 'Transaction status update'],
  completed: ['اكتملت معاملتك', 'Your transaction is complete'],
  review_request: ['رأيك يهمنا', 'Your opinion matters'],
  renewal_reminder: ['تذكير التجديد', 'Renewal reminder'],
  appointment_booked: ['تم حجز موعدك', 'Your appointment is booked'],
  appointment_reminder: ['تذكير بموعدك', 'Appointment reminder'],
  inquiry_received: ['وصلنا استفسارك', 'We received your inquiry'],
  inquiry_reply: ['ردّنا على استفسارك', 'Our reply to your inquiry'],
  consultation_confirmed: ['تم تأكيد استشارتك', 'Your consultation is confirmed'],
  prepare_documents: ['حضّر مستنداتك', 'Prepare your documents'],
  next_steps: ['كيف نكمل معاملتك', 'How we complete your transaction'],
  draft_saved: ['طلبك محفوظ', 'Your request is saved'],
  book_appointment: ['احجز موعدًا', 'Book an appointment'],
  followup_completed: ['هل اكتملت معاملتك؟', 'Has your transaction completed?'],
  thank_you: ['سعدنا بخدمتك', 'Glad to serve you'],
  gov_receipt_verifying: ['وصل الرسوم قيد التأكد', 'Government-fee receipt being verified'],
  gov_receipt_verified: ['تم التأكد من وصل الرسوم', 'Government-fee receipt verified'],
}
