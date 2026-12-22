import type { Env } from './types'
import { hmacHex, newId, openText, randomToken, sha256Hex, sealText } from './crypto'

// Customer email: a welcome email (with the confirmation link) first, then the invoice when the customer starts the transaction.
// Nothing is sent unless EMAIL_MODE is configured ('brevo'); tests use 'capture'. Invoices go only to a CONFIRMED address.
export type Mail = { to: string; subject: string; html: string; text: string; lang?: string; template?: { kind: MailKind; params: Record<string, string | boolean> } }
export type MailKind = 'welcome' | 'confirmed' | 'invoice' | 'request_received' | 'documents_needed' | 'under_review' | 'completed' | 'payment_reminder'
type JourneyKind = 'request_received' | 'documents_needed' | 'under_review' | 'completed'
const LANGS = ['ar', 'en', 'ru', 'zh', 'fr', 'ur']
export const mailbox: Mail[] = [] // 'capture' mode only (never used in production)

export const emailMode = (env: Env): 'none' | 'brevo' | 'capture' =>
  env.EMAIL_MODE === 'brevo' && env.BREVO_API_KEY && env.EMAIL_FROM ? 'brevo' : env.EMAIL_MODE === 'capture' && env.ENVIRONMENT !== 'production' ? 'capture' : 'none'

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string))
export const validEmail = (e: unknown): e is string => typeof e === 'string' && e.length <= 120 && /^[^\s@<>"',;:()\[\]\\]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/.test(e)

/** Brevo template id for this kind in this language: EMAIL_TEMPLATES (JSON) first, then the older single-id variables for welcome/invoice. */
function templateId(env: Env, kind: MailKind, lang?: string): number {
  try { const t = (JSON.parse(env.EMAIL_TEMPLATES ?? '{}') as Record<string, Record<string, number>>)[kind]; const id = Number(t?.[lang && LANGS.includes(lang) ? lang : 'en'] ?? t?.en); if (Number.isInteger(id) && id > 0) return id } catch { /* bad JSON: ignore */ }
  return Number(kind === 'welcome' ? env.EMAIL_TEMPLATE_WELCOME : kind === 'invoice' ? env.EMAIL_TEMPLATE_INVOICE : NaN)
}

async function transmit(env: Env, m: Mail): Promise<boolean> {
  const mode = emailMode(env)
  if (mode === 'capture') { mailbox.push(m); return true }
  if (mode !== 'brevo') return false
  try {
    const r = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST', headers: { 'api-key': env.BREVO_API_KEY as string, 'content-type': 'application/json', accept: 'application/json' },
      // If the owner edits the design in Brevo (a transactional template id is configured), use it with the data as parameters; otherwise send the built-in HTML.
      body: JSON.stringify((() => { const tid = m.template ? templateId(env, m.template.kind, m.lang) : NaN
        return Number.isInteger(tid) && tid > 0 && m.template ? { to: [{ email: m.to }], templateId: tid, params: m.template.params } : { sender: { email: env.EMAIL_FROM, name: env.EMAIL_FROM_NAME ?? env.COMPANY_NAME_EN }, to: [{ email: m.to }], subject: m.subject, htmlContent: m.html, textContent: m.text } })()),
      signal: AbortSignal.timeout(15000),
    })
    return r.ok
  } catch { return false }
}

const APP = 'https://app.truthfulclearance.com'
type Header = 'dubai' | 'welcome' | 'confirmed' | 'request' | 'docs' | 'invoice'
// Each email has its own gold Dubai header (hosted with the web app: mobile/public/email); every email ends with the same contact footer.
const wrap = (env: Env, ar: string, en: string, header: Header = 'dubai') => {
  const co = [env.COMPANY_NAME_AR ?? 'تروثفل لخدمات التخليص ذ.م.م', env.COMPANY_NAME_EN ?? 'Truthful Clearance Services LLC']
  const head = `<a href="https://truthfulclearance.com"><img src="${APP}/email/header-${header}.jpg" width="560" alt="Truthful · Document Clearing Services" style="display:block;width:100%;max-width:560px;height:auto;border:0;border-radius:14px 14px 0 0"></a>`
  const pill = 'display:inline-block;margin:4px 3px;padding:8px 16px;border:1px solid #3a3a3a;border-radius:999px;color:#f2f2f2;text-decoration:none;font-size:13px;line-height:1.2'
  const foot = `<div style="background:#0a0a0a;border-radius:0 0 14px 14px;padding:30px 20px 26px;text-align:center;color:#9a9a9a;font-size:12px;line-height:1.7"><div dir="rtl" style="color:#ff991c;font-weight:700;font-size:16px;letter-spacing:.2px">${esc(co[0]!)}</div><div style="color:#d6d6d6;font-size:13px;margin-top:2px">${esc(co[1]!)}</div><div style="width:44px;height:2px;background:#ff991c;margin:16px auto 14px;border-radius:2px"></div><div dir="ltr"><a href="https://wa.me/971525949522" style="${pill}">WhatsApp</a><a href="tel:+971525949522" style="${pill}">+971 52 594 9522</a><a href="mailto:support@truthfulclearance.com" style="${pill}">support@truthfulclearance.com</a></div><div style="margin-top:14px;color:#8a8a8a">Al Qusais Plaza, Dubai · truthfulclearance.com</div></div>`
  return `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#222;background:#ffffff;border:1px solid #e4e4e4;border-radius:14px;overflow:hidden">${head}<div style="padding:22px 20px 24px"><div dir="rtl" style="text-align:right">${ar}</div><hr style="margin:18px 0;border:0;border-top:1px solid #ddd"><div dir="ltr" style="text-align:left">${en}</div></div>${foot}</div>`
}

/** Sets (or replaces) the customer's email, un-confirms it and queues the welcome email that carries the confirmation link. */
export async function setCustomerEmail(env: Env, userId: string, email: string): Promise<void> {
  const token = randomToken(32), now = Date.now(), lower = email.trim().toLowerCase()
  const emailHash = await hmacHex(env.PEPPER, `email:${lower}`) // lets the customer sign in with this email (POST /v1/auth/login)
  const taken = await env.DB.prepare('SELECT id FROM users WHERE email_hash=? AND id!=? AND deleted_at IS NULL').bind(emailHash, userId).first()
  if (taken) throw new Error('email_taken')
  await env.DB.batch([
    env.DB.prepare('UPDATE users SET email_enc=?, email_hash=?, email_verified_at=NULL, email_token_hash=?, email_token_expires=? WHERE id=?').bind(await sealText(env.DATA_KEY, `user-email:${userId}`, lower), emailHash, await sha256Hex(token), now + 7 * 86400000, userId),
    env.DB.prepare("DELETE FROM email_outbox WHERE user_id=? AND kind='welcome' AND status!='sent'").bind(userId),
    env.DB.prepare("INSERT OR IGNORE INTO email_outbox (id,user_id,kind,ref_id,created_at) VALUES (?,?,'welcome','',?)").bind(newId(), userId, now),
  ])
  pendingToken.set(userId, token) // the raw token lives only until the welcome email is composed
  await flushUser(env, userId)
}
const pendingToken = new Map<string, string>()

/** One-time code email (password reset). Built-in bilingual HTML; no template needed. Returns false when email is not configured or the send failed. */
export async function sendCodeEmail(env: Env, to: string, lang: string, code: string): Promise<boolean> {
  const co = env.COMPANY_NAME_EN ?? 'Truthful Clearance Services LLC'
  return transmit(env, {
    to, lang, subject: `رمز التحقق ${code} · Your code ${code}`,
    html: wrap(env, `<h2>رمز التحقق</h2><p>أدخل هذا الرمز في التطبيق لتعيين كلمة مرور جديدة. صالح لمدة 10 دقائق. إن لم تطلبه فتجاهل هذه الرسالة.</p><p style="font-size:32px;letter-spacing:6px;font-weight:bold;direction:ltr">${esc(code)}</p>`,
      `<h2>Your code</h2><p>Enter this code in the app to set a new password. Valid for 10 minutes. If you did not ask for it, ignore this email.</p><p style="font-size:32px;letter-spacing:6px;font-weight:bold">${esc(code)}</p>`),
    text: `${co}: ${code}`,
  })
}

export async function enqueueInvoiceEmail(env: Env, userId: string, docId: string): Promise<void> {
  await env.DB.prepare("INSERT OR IGNORE INTO email_outbox (id,user_id,kind,ref_id,created_at) VALUES (?,?,'invoice',?,?)").bind(newId(), userId, docId, Date.now()).run()
  await flushUser(env, userId).catch(() => null)
}

/** Payment reminder: due 3 days after the invoice; skipped at send time if the invoice was paid or voided. */
export async function enqueueInvoiceReminder(env: Env, userId: string, docId: string): Promise<void> {
  await env.DB.prepare("INSERT OR IGNORE INTO email_outbox (id,user_id,kind,ref_id,created_at,due_at) VALUES (?,?,'payment_reminder',?,?,?)").bind(newId(), userId, docId, Date.now(), Date.now() + 3 * 86400000).run()
}

/** Confirms the address from the link in the welcome email, then sends anything that was waiting. */
export async function confirmEmail(env: Env, token: string): Promise<boolean> {
  const h = await sha256Hex(token)
  const u = await env.DB.prepare('SELECT id FROM users WHERE email_token_hash=? AND email_token_expires>? AND deleted_at IS NULL').bind(h, Date.now()).first<{ id: string }>()
  if (!u) return false
  const r = await env.DB.prepare('UPDATE users SET email_verified_at=?, email_token_hash=NULL WHERE id=? AND email_token_hash=?').bind(Date.now(), u.id, h).run()
  if (!r.meta.changes) return false
  await flushUser(env, u.id).catch(() => null)
  await sendConfirmedMail(env, u.id).catch(() => null)
  return true
}

/** After the address is confirmed: what happens next, in four steps (the journey's second message). */
async function sendConfirmedMail(env: Env, userId: string): Promise<void> {
  if (emailMode(env) === 'none') return
  const u = await env.DB.prepare('SELECT email_enc,language,email_lang FROM users WHERE id=? AND deleted_at IS NULL').bind(userId).first<{ email_enc: string | null; language: string; email_lang: string | null }>()
  if (!u?.email_enc) return
  const to = await openText(env.DATA_KEY, `user-email:${userId}`, u.email_enc)
  const app = APP
  const btn = (t: string) => `<p><a href="${app}" style="background:#9a6b1f;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none">${t}</a></p>`
  await transmit(env, {
    to, lang: u.email_lang && LANGS.includes(u.email_lang) ? u.email_lang : u.language, subject: 'تم تأكيد بريدك · Your email is confirmed',
    html: wrap(env, `<h2>تم تأكيد بريدك الإلكتروني</h2><p>أصبح حسابك جاهزًا. هذه خطواتك:</p><ol><li>افتح التطبيق واختر الخدمة التي تحتاجها.</li><li>أدخل بياناتك وارفع المستندات المطلوبة (جواز أو هوية أو غيرها).</li><li>نراجع طلبك ونتابع المعاملة مع الجهات الحكومية.</li><li>نخبرك بكل مرحلة هنا وفي التطبيق، وتصلك الفاتورة على بريدك.</li></ol>${btn('افتح التطبيق')}`,
      `<h2>Your email is confirmed</h2><p>Your account is ready. Here is what happens next:</p><ol><li>Open the app and choose the service you need.</li><li>Enter your details and upload the required documents (passport, ID, etc.).</li><li>We review your request and follow the transaction with the authorities.</li><li>We update you at every stage here and in the app, and your invoice arrives by email.</li></ol>${btn('Open the app')}`, 'confirmed'),
    text: `Your email is confirmed. Open the app: ${app}`,
    template: { kind: 'confirmed', params: { app_url: app } },
  })
}

type Row = { id: string; kind: string; ref_id: string; attempts: number }
/** Sends this customer's queued emails in order: welcome first, then invoices (only to a confirmed address). Failures stay queued for the retry job. */
export async function flushUser(env: Env, userId: string): Promise<void> {
  if (emailMode(env) === 'none') return
  const u = await env.DB.prepare('SELECT email_enc,email_verified_at,language,email_lang FROM users WHERE id=? AND deleted_at IS NULL').bind(userId).first<{ email_enc: string | null; email_verified_at: number | null; language: string; email_lang: string | null }>()
  if (!u?.email_enc) return
  const to = await openText(env.DATA_KEY, `user-email:${userId}`, u.email_enc)
  const rows = (await env.DB.prepare("SELECT id,kind,ref_id,attempts FROM email_outbox WHERE user_id=? AND status='pending' AND attempts<6 AND due_at<=? ORDER BY CASE kind WHEN 'welcome' THEN 0 ELSE 1 END, created_at").bind(userId, Date.now()).all<Row>()).results
  for (const row of rows) {
    if (row.kind !== 'welcome' && !u.email_verified_at) continue // wait until the address is confirmed
    const lang = u.email_lang && LANGS.includes(u.email_lang) ? u.email_lang : u.language
    const mail = row.kind === 'welcome' ? await welcomeMail(env, userId, to) : row.kind === 'invoice' ? await invoiceMail(env, userId, row.ref_id, to) : row.kind === 'payment_reminder' ? await invoiceMail(env, userId, row.ref_id, to, true) : await journeyMail(env, row.kind as JourneyKind, row.ref_id, to, lang)
    if (mail) mail.lang = lang
    if (!mail) { await env.DB.prepare("UPDATE email_outbox SET status='skipped' WHERE id=?").bind(row.id).run(); continue }
    const ok = await transmit(env, mail)
    await env.DB.prepare(ok ? "UPDATE email_outbox SET status='sent', sent_at=?, attempts=attempts+1 WHERE id=?" : "UPDATE email_outbox SET attempts=attempts+1, last_error='send_failed' WHERE id=?").bind(...(ok ? [Date.now(), row.id] : [row.id])).run()
    if (!ok) break // keep the order: do not send the invoice before the welcome email
  }
}

/** Retry job (cron): everything still pending. */
export async function flushAll(env: Env): Promise<void> {
  const users = await env.DB.prepare("SELECT DISTINCT user_id FROM email_outbox WHERE status='pending' AND attempts<6 AND due_at<=? LIMIT 50").bind(Date.now()).all<{ user_id: string }>()
  for (const u of users.results) await flushUser(env, u.user_id).catch(() => null)
}

async function welcomeMail(env: Env, userId: string, to: string): Promise<Mail | null> {
  let token = pendingToken.get(userId)
  if (!token) { // retry after a restart: issue a fresh confirmation link
    token = randomToken(32)
    await env.DB.prepare('UPDATE users SET email_token_hash=?, email_token_expires=? WHERE id=? AND email_verified_at IS NULL').bind(await sha256Hex(token), Date.now() + 7 * 86400000, userId).run()
  }
  const base = (env.PUBLIC_BASE_URL ?? '').replace(/\/$/, '')
  const link = `${base}/v1/email/confirm?token=${encodeURIComponent(token)}`
  pendingToken.delete(userId)
  const co = env.COMPANY_NAME_EN ?? 'Truthful Clearance Services LLC'
  return {
    to, subject: `مرحباً بك في تروثفل · Welcome to ${co}`,
    html: wrap(env, `<h2>مرحباً بك!</h2><p>شكراً لتسجيلك لدينا. يرجى تأكيد بريدك الإلكتروني ليصلك عليه إصدار فواتير أتعابنا.</p><p><a href="${esc(link)}" style="background:#9a6b1f;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none">تأكيد البريد الإلكتروني</a></p>`,
      `<h2>Welcome!</h2><p>Thank you for registering. Please confirm your email so we can send you the invoice for our fee.</p><p><a href="${esc(link)}" style="background:#9a6b1f;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none">Confirm my email</a></p>`, 'welcome'),
    text: `Welcome to ${co}. Confirm your email: ${link}`,
    template: { kind: 'welcome', params: { confirm_url: link } },
  }
}

async function invoiceMail(env: Env, userId: string, docId: string, to: string, reminder = false): Promise<Mail | null> {
  const d = await env.DB.prepare("SELECT number,total_fils,snapshot,status FROM fin_documents WHERE id=? AND doc_type='invoice'").bind(docId).first<{ number: string; total_fils: number; snapshot: string; status: string }>()
  if (!d || d.status !== 'issued') return null // voided or missing: nothing to send
  if (reminder) { // only while the invoice is still unpaid
    const paid = (await env.DB.prepare('SELECT COALESCE(SUM(amount_fils),0) n FROM allocations WHERE invoice_id=?').bind(docId).first<{ n: number }>())?.n ?? 0
    if (paid >= d.total_fils) return null
  }
  let s: any = {}; try { s = JSON.parse(d.snapshot) } catch { /* */ }
  const aed = `AED ${(d.total_fils / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  const title = s.requestTitle ?? {}
  const test = '<p style="color:#a3261a"><b>TEST COPY / نسخة تجريبية</b></p>'
  const bank = env.COMPANY_PAYMENT_NOTE ? esc(env.COMPANY_PAYMENT_NOTE) : ''
  if (reminder) {
    const btn = (t: string) => `<p><a href="${APP}" style="background:#9a6b1f;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none">${t}</a></p>`
    return {
      to, subject: `تذكير بفاتورة الأتعاب ${d.number} · Invoice reminder ${d.number}`,
      html: wrap(env, `${test}<h2>تذكير بفاتورة أتعاب الشركة</h2><p>نذكّرك بأن الفاتورة رقم <b dir="ltr">${esc(d.number)}</b> بقيمة <b dir="ltr">${aed}</b> لا تزال بانتظار السداد لنبدأ أو نواصل متابعة معاملتك.</p><p>${bank}</p>${btn('عرض الفاتورة وسدادها')}`,
        `${test}<h2>Company fee invoice reminder</h2><p>A friendly reminder that invoice <b>${esc(d.number)}</b> for <b>${aed}</b> is still pending payment so we can start or continue your transaction.</p><p>${bank}</p>${btn('View &amp; pay invoice')}`, 'invoice'),
      text: `Reminder: invoice ${d.number} for ${aed} is still unpaid. ${APP}`,
      template: { kind: 'payment_reminder', params: { invoice_number: d.number, amount: aed, request_title_ar: String(title.ar ?? ''), request_title_en: String(title.en ?? ''), payment_note: env.COMPANY_PAYMENT_NOTE ?? '', app_url: APP } },
    }
  }
  return {
    to, subject: `فاتورة ${d.number} · Invoice ${d.number}`,
    html: wrap(env, `${test}<h2>فاتورة أتعاب الشركة</h2><p>الطلب: <b>${esc(title.ar ?? '')}</b><br>رقم الفاتورة: <b dir="ltr">${esc(d.number)}</b><br>المبلغ المستحق: <b dir="ltr">${aed}</b></p><p>الدفع مقدماً بالتحويل البنكي أو نقداً. ${bank}</p><p>الرسوم الحكومية تُدفع مباشرة للجهة عبر رابطها الرسمي ولا تشملها هذه الفاتورة. تجد الفاتورة الكاملة في التطبيق.</p>`,
      `${test}<h2>Invoice for the Company fee</h2><p>Request: <b>${esc(title.en ?? '')}</b><br>Invoice: <b>${esc(d.number)}</b><br>Amount due: <b>${aed}</b></p><p>Payable in advance by bank transfer or cash. ${bank}</p><p>Government fees are paid directly to the authority through its official link and are not part of this invoice. The full invoice is in the app.</p>`, 'invoice'),
    text: `Invoice ${d.number}: ${aed}. Payable in advance by bank transfer or cash. Government fees are paid directly to the authority.`,
    template: { kind: 'invoice', params: { invoice_number: d.number, amount: aed, request_title_ar: String(title.ar ?? ''), request_title_en: String(title.en ?? ''), payment_note: env.COMPANY_PAYMENT_NOTE ?? '', is_test: true } },
  }
}

/** App journey: queued by status changes (see recordTransition). Sent to a confirmed address only, once per event. */
export async function enqueueJourneyEmail(env: Env, requestId: string, kind: JourneyKind): Promise<void> {
  const r = await env.DB.prepare('SELECT user_id FROM requests WHERE id=? AND deleted_at IS NULL').bind(requestId).first<{ user_id: string }>()
  if (!r) return
  const ref = kind === 'request_received' ? requestId : `${requestId}:${Date.now()}`
  await env.DB.prepare('INSERT OR IGNORE INTO email_outbox (id,user_id,kind,ref_id,created_at) VALUES (?,?,?,?,?)').bind(newId(), r.user_id, kind, ref, Date.now()).run()
  await flushUser(env, r.user_id).catch(() => null)
}

const J: Record<string, Record<JourneyKind, { subject: string; title: string; body: string }>> = {
  ar: { request_received: { subject: 'استلمنا طلبك · تروثفول', title: 'استلمنا طلبك', body: 'سيراجع فريقنا طلبك ويخبرك بالخطوة التالية. يمكنك متابعة الحالة في التطبيق.' },
        under_review: { subject: 'طلبك قيد المراجعة · تروثفول', title: 'نراجع طلبك الآن', body: 'تم استلام مستنداتك بنجاح، ويعمل فريقنا على متابعة معاملتك مع الجهات الحكومية المختصة.' },
        completed: { subject: 'تم إنجاز معاملتك · تروثفول', title: 'اكتملت معاملتك بنجاح', body: 'يسعدنا إبلاغك بأن طلبك قد تم إنجازه بالكامل. يمكنك عرض المستندات النهائية وتحميلها من التطبيق.' },
        documents_needed: { subject: 'مستندات مطلوبة لطلبك · تروثفول', title: 'نحتاج مستندات إضافية', body: 'لمتابعة طلبك نحتاج المستندات التالية. ارفعها من التطبيق.' } },
  en: { request_received: { subject: 'We received your request · Truthful', title: 'We received your request', body: 'Our team will review your request and tell you the next step. You can follow the status in the app.' },
        under_review: { subject: 'Your request is under review · Truthful', title: 'Your request is under review', body: 'We have received your documents and our specialists are following up on your transaction with the relevant authorities.' },
        completed: { subject: 'Your transaction is complete · Truthful', title: 'Your transaction is complete', body: 'We are pleased to confirm that your request has been completed. You can view and download your final documents in the app.' },
        documents_needed: { subject: 'Documents needed for your request · Truthful', title: 'We need more documents', body: 'To continue your request we need the documents below. Upload them in the app.' } },
}
/** Built-in HTML (Arabic + English); the designed per-language versions are Brevo templates (EMAIL_TEMPLATES) fed with the same params. */
async function journeyMail(env: Env, kind: JourneyKind, ref: string, to: string, lang: string): Promise<Mail | null> {
  const requestId = ref.split(':')[0] as string
  const r = await env.DB.prepare("SELECT data,status FROM requests WHERE id=? AND deleted_at IS NULL").bind(requestId).first<{ data: string; status: string }>()
  if (!r) return null
  if (kind === 'documents_needed' && r.status !== 'needs_documents') return null // already answered: nothing to ask
  let d: any = {}; try { d = JSON.parse(r.data) } catch { /* */ }
  const title = d.title ?? {}
  const docs = kind === 'documents_needed'
    ? (await env.DB.prepare('SELECT label_ar,label_en,note_ar,note_en FROM missing_documents WHERE request_id=? AND resolved_at IS NULL ORDER BY created_at').bind(requestId).all<{ label_ar: string; label_en: string; note_ar: string; note_en: string }>()).results
    : []
  const ar = J.ar![kind], en = J.en![kind]
  const list = (k: 'ar' | 'en') => docs.length ? `<ul>${docs.map((x) => `<li>${esc(k === 'ar' ? x.label_ar : x.label_en)}${(k === 'ar' ? x.note_ar : x.note_en) ? ` — ${esc(k === 'ar' ? x.note_ar : x.note_en)}` : ''}</li>`).join('')}</ul>` : ''
  const jbtn = (k: JourneyKind, l: 'ar' | 'en') => k === 'under_review' || k === 'completed' ? `<p><a href="${APP}" style="background:#9a6b1f;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none">${l === 'ar' ? (k === 'completed' ? 'عرض وتحميل المستندات' : 'متابعة حالة الطلب') : (k === 'completed' ? 'View &amp; download documents' : 'Track request')}</a></p>` : ''
  const label = (x: { label_ar: string; label_en: string }) => (lang === 'ar' || lang === 'ur' ? x.label_ar : x.label_en)
  return {
    to, subject: `${ar.subject} · ${en.subject.split(' · ')[0]}`,
    html: wrap(env, `<h2>${ar.title}</h2><p>الطلب: <b>${esc(title.ar ?? '')}</b> <span dir="ltr">#${esc(requestId.slice(0, 8).toUpperCase())}</span></p><p>${ar.body}</p>${list('ar')}${jbtn(kind, 'ar')}`, `<h2>${en.title}</h2><p>Request: <b>${esc(title.en ?? '')}</b> (#${esc(requestId.slice(0, 8).toUpperCase())})</p><p>${en.body}</p>${list('en')}${jbtn(kind, 'en')}`, kind === 'documents_needed' ? 'docs' : kind === 'completed' ? 'confirmed' : 'request'),
    text: `${en.title}. ${en.body}`,
    template: { kind, params: { request_ref: requestId.slice(0, 8).toUpperCase(), request_title_ar: String(title.ar ?? ''), request_title_en: String(title.en ?? ''), documents: docs.map(label).join('\n'), app_url: env.APP_URL ?? 'https://truthfulclearance.com' } },
  }
}
