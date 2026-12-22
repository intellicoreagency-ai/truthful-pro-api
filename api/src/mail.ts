import type { Env } from './types'
import { COPY, RTL, fill, langOf, type Lang } from './mailtext'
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
// One complete email per app language (see mailtext.ts). Cairo for Arabic/Urdu and Latin text; web fonts load in Apple Mail and most apps, other clients fall back to the system font of the language.
const FONT = "'Cairo','Segoe UI',Tahoma,'Noto Sans Arabic','Noto Sans SC','PingFang SC','Microsoft YaHei','Helvetica Neue',Arial,sans-serif"
const GOLD = 'background:linear-gradient(135deg,#D4AF37 0%,#B58E2A 100%);background-color:#C59B27'
const ui = {
  h: (t: string) => `<h1 style="margin:0 0 10px 0;font-size:24px;font-weight:800;color:#8C6D1F;line-height:1.4">${esc(t)}</h1>`,
  p: (t: string, extra = '') => `<p style="margin:0 0 18px 0;font-size:15px;color:#2C2C2C;line-height:1.8;${extra}">${esc(t)}</p>`,
  btn: (t: string, url: string) => `<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:8px 0 4px 0"><tr><td align="center" style="border-radius:50px;${GOLD}"><a href="${esc(url)}" target="_blank" style="display:inline-block;padding:12px 32px;font-size:15px;font-weight:700;color:#111111;text-decoration:none;border-radius:50px">${esc(t)}</a></td></tr></table>`,
  badge: (t: string) => `<div style="margin:0 0 14px 0"><span style="display:inline-block;padding:5px 14px;border-radius:8px;background:#FBEAE7;border:1px solid #E5A99F;color:#8B1A10;font-size:12px;font-weight:700">${esc(t)}</span></div>`,
  steps: (items: readonly string[]) => `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 22px 0">${items.map((x, i) => `<tr><td width="34" valign="top" style="padding-bottom:12px"><span style="display:inline-block;width:24px;height:24px;line-height:24px;text-align:center;border-radius:50%;background-color:#C59B27;color:#FFFFFF;font-size:12px;font-weight:700">${i + 1}</span></td><td valign="top" style="padding-bottom:12px;font-size:14px;color:#2C2C2C;line-height:1.7">${esc(x)}</td></tr>`).join('')}</table>`,
  rows: (items: [string, string, boolean?][]) => `<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 18px 0">${items.map(([k, v, hl]) => `<tr><td style="padding:5px 0;font-size:13px;color:#7A6A3A;white-space:nowrap">${esc(k)}</td><td style="padding:5px 14px;font-size:15px;color:#1A1A1A;font-weight:700"><span dir="ltr"${hl ? ' style="background:#F7EFD3;border:1px solid #E0CE8E;border-radius:6px;padding:3px 10px;color:#7A5A12"' : ''}>${esc(v)}</span></td></tr>`).join('')}</table>`,
  list: (items: string[]) => items.length ? `<ul style="margin:0 0 18px 0;padding:0 22px;font-size:14px;color:#2C2C2C;line-height:1.8">${items.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '',
}
const layout = (env: Env, lang: Lang, header: Header, inner: string): string => {
  const co = [env.COMPANY_NAME_AR ?? 'تروثفل لخدمات التخليص ذ.م.م', env.COMPANY_NAME_EN ?? 'Truthful Clearance Services LLC']
  const dir = RTL.has(lang) ? 'rtl' : 'ltr', al = dir === 'rtl' ? 'right' : 'left'
  return `<!DOCTYPE html><html lang="${lang}" dir="${dir}"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800&amp;display=swap" rel="stylesheet"><title>Truthful Clearance</title></head>`
    + `<body style="margin:0;padding:0;background-color:#F4F1EA;font-family:${FONT};-webkit-font-smoothing:antialiased"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#F4F1EA;padding:24px 12px"><tr><td align="center">`
    + `<table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;width:100%;background-color:#FFFFFF;border-radius:16px;overflow:hidden;box-shadow:0 12px 32px rgba(20,20,20,0.08);border:1px solid #E6DEC8">`
    + `<tr><td align="center" style="background-color:#111111;padding:18px 24px 12px 24px"><div dir="rtl" style="color:#D4AF37;font-size:16px;font-weight:700">${esc(co[0]!)}</div><div style="color:#D4AF37;font-size:12px;letter-spacing:1px;margin-top:2px">${esc(co[1]!)}</div></td></tr>`
    + `<tr><td style="background-color:#111111;border-bottom:3px solid #D4AF37;line-height:0"><a href="https://truthfulclearance.com"><img src="${APP}/email/header-${header}.jpg" width="600" alt="Truthful Clearance" style="width:100%;max-width:600px;height:auto;display:block;border:0"></a></td></tr>`
    + `<tr><td dir="${dir}" align="${al}" style="padding:34px 36px 32px 36px;text-align:${al}">${inner}</td></tr>`
    + `<tr><td align="center" style="background-color:#141414;border-top:3px solid #D4AF37;padding:28px 24px;text-align:center;color:#D4AF37"><div dir="rtl" style="color:#D4AF37;font-size:15px;font-weight:700">${esc(co[0]!)}</div><div style="color:#D4AF37;font-size:13px;margin-top:3px">${esc(co[1]!)}</div>`
    + `<table role="presentation" cellspacing="0" cellpadding="0" border="0" align="center" dir="ltr" style="margin:18px auto 14px auto;width:100%;max-width:340px;border:1px solid #D4AF37;border-radius:14px;overflow:hidden">`
    + `<tr><td align="center" style="background-color:#D4AF37;border-bottom:1px solid #D4AF37"><a href="https://wa.me/971525949522" style="display:block;padding:12px 10px;font-size:14px;font-weight:700;color:#111111;text-decoration:none">WhatsApp</a></td></tr>`
    + `<tr><td align="center" style="border-bottom:1px solid #4A3F1C"><a href="tel:+971525949522" style="display:block;padding:12px 10px;font-size:14px;color:#D4AF37;text-decoration:none">+971 52 594 9522</a></td></tr>`
    + `<tr><td align="center"><a href="mailto:support@truthfulclearance.com" style="display:block;padding:12px 10px;font-size:14px;color:#D4AF37;text-decoration:none">support@truthfulclearance.com</a></td></tr></table>`
    + `<div dir="ltr" style="font-size:13px;color:#D4AF37">Al Qusais Plaza, Dubai</div></td></tr>`
    + `</table></td></tr></table></body></html>`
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

/** One-time code email (password reset), in the customer's language. Returns false when email is not configured or the send failed. */
export async function sendCodeEmail(env: Env, to: string, lang: string, code: string): Promise<boolean> {
  const l = langOf(lang), c = COPY[l].code
  return transmit(env, {
    to, lang: l, subject: fill(c.s, { code }),
    html: layout(env, l, 'dubai', `${ui.h(c.t)}${ui.p(c.b)}<p dir="ltr" style="margin:0 0 6px 0;font-size:34px;letter-spacing:8px;font-weight:800;color:#8C6D1F;text-align:center">${esc(code)}</p>`),
    text: `${c.t}: ${code}`,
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
  const l = langOf(u.email_lang ?? u.language), c = COPY[l].confirmed
  await transmit(env, {
    to, lang: l, subject: c.s,
    html: layout(env, l, 'confirmed', `${ui.h(c.t)}${ui.p(c.lead, 'font-weight:600')}${ui.steps(c.steps)}${ui.btn(c.btn, APP)}`),
    text: `${c.t}. ${APP}`,
    template: { kind: 'confirmed', params: { app_url: APP } },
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
    const lang = langOf(u.email_lang ?? u.language)
    const mail = row.kind === 'welcome' ? await welcomeMail(env, userId, to, lang) : row.kind === 'invoice' ? await invoiceMail(env, userId, row.ref_id, to, lang) : row.kind === 'payment_reminder' ? await invoiceMail(env, userId, row.ref_id, to, lang, true) : await journeyMail(env, row.kind as JourneyKind, row.ref_id, to, lang)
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


async function welcomeMail(env: Env, userId: string, to: string, lang: Lang): Promise<Mail | null> {
  let token = pendingToken.get(userId)
  if (!token) { // retry after a restart: issue a fresh confirmation link
    token = randomToken(32)
    await env.DB.prepare('UPDATE users SET email_token_hash=?, email_token_expires=? WHERE id=? AND email_verified_at IS NULL').bind(await sha256Hex(token), Date.now() + 7 * 86400000, userId).run()
  }
  const base = (env.PUBLIC_BASE_URL ?? '').replace(/\/$/, '')
  const link = `${base}/v1/email/confirm?token=${encodeURIComponent(token)}`
  pendingToken.delete(userId)
  const c = COPY[lang].welcome
  return {
    to, lang, subject: c.s,
    html: layout(env, lang, 'welcome', `${ui.h(c.t)}${ui.p(c.b)}${ui.btn(c.btn, link)}`),
    text: `${c.t} ${c.b} ${link}`,
    template: { kind: 'welcome', params: { confirm_url: link } },
  }
}

async function invoiceMail(env: Env, userId: string, docId: string, to: string, lang: Lang, reminder = false): Promise<Mail | null> {
  const d = await env.DB.prepare("SELECT number,total_fils,snapshot,status FROM fin_documents WHERE id=? AND doc_type='invoice'").bind(docId).first<{ number: string; total_fils: number; snapshot: string; status: string }>()
  if (!d || d.status !== 'issued') return null // voided or missing: nothing to send
  if (reminder) { // only while the invoice is still unpaid
    const paid = (await env.DB.prepare('SELECT COALESCE(SUM(amount_fils),0) n FROM allocations WHERE invoice_id=?').bind(docId).first<{ n: number }>())?.n ?? 0
    if (paid >= d.total_fils) return null
  }
  let s: any = {}; try { s = JSON.parse(d.snapshot) } catch { /* */ }
  const aed = `AED ${(d.total_fils / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  const title = s.requestTitle ?? {}
  const rtitle = String((RTL.has(lang) ? title.ar : title.en) ?? title.en ?? title.ar ?? '')
  const C = COPY[lang], iv = C.invoice
  const bank = env.COMPANY_PAYMENT_NOTE ? ui.p(env.COMPANY_PAYMENT_NOTE, 'font-size:13px;color:#555') : ''
  const params = { invoice_number: d.number, amount: aed, request_title_ar: String(title.ar ?? ''), request_title_en: String(title.en ?? ''), payment_note: env.COMPANY_PAYMENT_NOTE ?? '', is_test: true }
  if (reminder) {
    const r = C.reminder
    return {
      to, lang, subject: fill(r.s, { n: d.number }),
      html: layout(env, lang, 'invoice', `${ui.badge(iv.test)}${ui.h(r.t)}${ui.p(fill(r.b, { n: d.number, amt: aed }))}${bank}${ui.btn(r.btn, APP)}`),
      text: `${fill(r.b, { n: d.number, amt: aed })} ${APP}`,
      template: { kind: 'payment_reminder', params: { ...params, app_url: APP } },
    }
  }
  return {
    to, lang, subject: fill(iv.s, { n: d.number }),
    html: layout(env, lang, 'invoice', `${ui.badge(iv.test)}${ui.h(iv.t)}${ui.rows([[iv.req, rtitle], [iv.inv, d.number], [iv.amt, aed, true]])}${ui.p(iv.pay)}${bank}${ui.p(iv.gov, 'font-size:13px;color:#555')}`),
    text: `${iv.s.replace('{n}', d.number)}: ${aed}. ${iv.pay}`,
    template: { kind: 'invoice', params },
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

/** Built-in HTML in the customer's language; the Brevo templates (EMAIL_TEMPLATES) are fed with the same params. */
async function journeyMail(env: Env, kind: JourneyKind, ref: string, to: string, lang: Lang): Promise<Mail | null> {
  const requestId = ref.split(':')[0] as string
  const r = await env.DB.prepare("SELECT data,status FROM requests WHERE id=? AND deleted_at IS NULL").bind(requestId).first<{ data: string; status: string }>()
  if (!r) return null
  if (kind === 'documents_needed' && r.status !== 'needs_documents') return null // already answered: nothing to ask
  let d: any = {}; try { d = JSON.parse(r.data) } catch { /* */ }
  const title = d.title ?? {}
  const docs = kind === 'documents_needed'
    ? (await env.DB.prepare('SELECT label_ar,label_en,note_ar,note_en FROM missing_documents WHERE request_id=? AND resolved_at IS NULL ORDER BY created_at').bind(requestId).all<{ label_ar: string; label_en: string; note_ar: string; note_en: string }>()).results
    : []
  const C = COPY[lang], ar = RTL.has(lang)
  const c = kind === 'request_received' ? C.received : kind === 'documents_needed' ? C.docs : kind === 'under_review' ? C.review : C.done
  const btn = kind === 'under_review' ? C.review.btn : kind === 'completed' ? C.done.btn : ''
  const ref8 = requestId.slice(0, 8).toUpperCase()
  const rtitle = String((ar ? title.ar : title.en) ?? title.en ?? title.ar ?? '')
  const label = (x: { label_ar: string; label_en: string; note_ar: string; note_en: string }) => { const n = ar ? x.note_ar : x.note_en; return `${ar ? x.label_ar : x.label_en}${n ? ` — ${n}` : ''}` }
  return {
    to, lang, subject: c.s,
    html: layout(env, lang, kind === 'documents_needed' ? 'docs' : kind === 'completed' ? 'confirmed' : 'request',
      `${ui.h(c.t)}${ui.rows([[C.invoice.req, rtitle], ['#', ref8]])}${ui.p(c.b)}${ui.list(docs.map(label))}${btn ? ui.btn(btn, APP) : ''}`),
    text: `${c.t}. ${c.b}`,
    template: { kind, params: { request_ref: ref8, request_title_ar: String(title.ar ?? ''), request_title_en: String(title.en ?? ''), documents: docs.map((x) => (ar ? x.label_ar : x.label_en)).join('\n'), app_url: env.APP_URL ?? 'https://truthfulclearance.com' } },
  }
}
