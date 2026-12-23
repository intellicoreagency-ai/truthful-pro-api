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
type Header = 'dubai' | 'welcome' | 'confirmed' | 'request' | 'docs' | 'invoice' | 'review' | 'completed' | 'reminder'
// One complete email per app language (see mailtext.ts). Cairo for Arabic/Urdu and Latin text; web fonts load in Apple Mail and most apps, other clients fall back to the system font of the language.
const FONTS: Record<Lang, { css: string; link: string }> = {
  ar: { css: "'Cairo','Segoe UI',Tahoma,'Noto Sans Arabic',Arial,sans-serif", link: 'Cairo:wght@400;600;700;800' },
  ur: { css: "'Noto Nastaliq Urdu','Jameel Noori Nastaleeq','Noto Naskh Arabic','Geeza Pro',Tahoma,serif", link: 'Noto+Nastaliq+Urdu:wght@400;700' },
  zh: { css: "'Noto Sans SC','PingFang SC','Hiragino Sans GB','Microsoft YaHei',Arial,sans-serif", link: 'Noto+Sans+SC:wght@400;700' },
  en: { css: "'Inter','Segoe UI','Helvetica Neue',Arial,sans-serif", link: 'Inter:wght@400;600;700;800' },
  fr: { css: "'Inter','Segoe UI','Helvetica Neue',Arial,sans-serif", link: 'Inter:wght@400;600;700;800' },
  ru: { css: "'Inter','Segoe UI','Helvetica Neue',Arial,sans-serif", link: 'Inter:wght@400;600;700;800' },
}
const SOFT = 'box-shadow:0 2px 10px rgba(11,18,32,0.08)'
const GOLD = '#D3AD4D'
const INK = '#0B1220'
const BODY = '#374151'
const WHY: Record<Lang, string> = {
  ar: 'وصلتك هذه الرسالة لأن لديك حساباً في تروثفل.', en: 'You are receiving this email because you have an account with Truthful.',
  ru: 'Вы получили это письмо, так как у вас есть аккаунт в Truthful.', zh: '您收到此邮件，是因为您在 Truthful 注册了账户。',
  fr: 'Vous recevez cet e-mail car vous avez un compte Truthful.', ur: 'آپ کو یہ ای میل اس لیے ملی کہ تروتھ فل میں آپ کا اکاؤنٹ ہے۔',
}
const ui = {
  h: (t: string) => `<h1 style="margin:0 0 12px;font-size:26px;font-weight:800;line-height:1.4;color:${INK}">${esc(t)}</h1>`,
  p: (t: string, extra = '') => `<p style="margin:0 0 18px;font-size:16px;line-height:1.75;color:${BODY};${extra}">${esc(t)}</p>`,
  btn: (t: string, url: string) => `<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:24px 0 4px"><tr><td align="center" bgcolor="${GOLD}" style="border-radius:10px;box-shadow:0 6px 16px rgba(211,173,77,0.45)"><a href="${esc(url)}" target="_blank" style="display:block;padding:14px 30px;font-size:16px;font-weight:700;line-height:1.4;color:${INK};text-decoration:none;border-radius:10px">${esc(t)}</a></td></tr></table>`,
  badge: (t: string) => `<p style="margin:0 0 14px"><span style="display:inline-block;padding:5px 12px;border:1px solid #E4C0B1;border-radius:6px;background:#FFF4EF;color:#873B28;font-size:12px;font-weight:700;${SOFT}">${esc(t)}</span></p>`,
  steps: (items: readonly string[]) => `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:6px 0 8px">${items.map((x, i) => `<tr><td width="40" valign="top" style="padding:9px 0"><span style="display:inline-block;width:26px;height:26px;line-height:26px;text-align:center;border-radius:13px;background:#F6EBC8;color:#7A5C12;font-size:13px;font-weight:800">${i + 1}</span></td><td valign="top" style="padding:9px 0;font-size:15px;line-height:1.7;color:${BODY}">${esc(x)}</td></tr>`).join('')}</table>`,
  rows: (items: [string, string, boolean?][]) => `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:6px 0 22px">${items.map(([k, v, hl]) => `<tr><td width="38%" valign="middle" style="padding:12px 0;border-bottom:1px solid #E5E7EB;font-size:13px;color:#6B7280">${esc(k)}</td><td valign="middle" style="padding:12px 0;border-bottom:1px solid #E5E7EB;font-size:${hl ? 20 : 15}px;font-weight:700;color:${INK}">${esc(v)}</td></tr>`).join('')}</table>`,
  list: (items: string[]) => items.length ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 14px;border:1px solid #E8DDBA;border-radius:10px;background:#FFFBF0;${SOFT}">${items.map((x, i) => `<tr><td style="padding:12px 16px;font-size:15px;line-height:1.6;color:${INK};${i ? 'border-top:1px solid #EFE6C8;' : ''}">${esc(x)}</td></tr>`).join('')}</table>` : '',
  code: (value: string) => `<div dir="ltr" style="margin:6px 0 10px;padding:16px 8px;border:1px solid #E5E7EB;border-radius:10px;background:#F9FAFB;${SOFT};font-family:Consolas,monospace;font-size:30px;letter-spacing:6px;font-weight:800;color:${INK};text-align:center">${esc(value)}</div>`,
}
/** Standard transactional layout: slim brand bar, slim skyline strip, white body, light footer with the three ways to reach us. */
const layout = (env: Env, lang: Lang, header: Header, inner: string): string => {
  const rtl = RTL.has(lang), dir = rtl ? 'rtl' : 'ltr', align = rtl ? 'right' : 'left'
  const ar = lang === 'ar'
  const nameAr = env.COMPANY_NAME_AR ?? 'تروثفل لخدمات التخليص ذ.م.م', nameEn = env.COMPANY_NAME_EN ?? 'Truthful Clearance Services LLC'
  const company = ar ? nameAr : nameEn
  const privacy = { ar: 'الخصوصية', en: 'Privacy', ru: 'Конфиденциальность', zh: '隐私政策', fr: 'Confidentialité', ur: 'رازداری' }[lang]
  const font = FONTS[lang].css
  const ur = lang === 'ur' ? '<style>h1{line-height:1.9!important}p,td,div{line-height:2.1!important}</style>' : ''
  const link = `display:inline-block;margin:0 9px;color:${INK};font-weight:700;text-decoration:none;white-space:nowrap`
  return `<!DOCTYPE html><html lang="${lang}" dir="${dir}"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><link href="https://fonts.googleapis.com/css2?family=${FONTS[lang].link}&display=swap" rel="stylesheet"><style>@media screen and (max-width:480px){.mail-pad{padding:26px 20px!important}}</style>${ur}</head>`
    + `<body style="margin:0;padding:0;background:#F3F4F6;font-family:${font};-webkit-text-size-adjust:100%"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#F3F4F6"><tr><td align="center" style="padding:20px 8px">`
    + `<!--[if mso]><table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]--><table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#FFFFFF" style="max-width:600px;border:1px solid #E5E7EB;border-radius:14px;border-collapse:separate;overflow:hidden;box-shadow:0 12px 36px rgba(11,18,32,0.16);font-family:${font}">`
    + `<tr><td align="center" bgcolor="${INK}" style="padding:18px 20px"><div dir="rtl" style="font-family:${FONTS.ar.css};font-size:19px;font-weight:800;line-height:1.5;color:#E1C272">${esc(nameAr)}</div><div dir="ltr" style="margin-top:1px;font-family:${FONTS.en.css};font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#AEB7C7">${esc(nameEn)}</div></td></tr>`
    + `<tr><td style="line-height:0;font-size:0;border-bottom:3px solid ${GOLD}"><img src="${APP}/email/header-${header}.jpg" width="600" alt="" style="display:block;width:100%;max-width:600px;height:auto;border:0"></td></tr>`
    + `<tr><td class="mail-pad" dir="${dir}" align="${align}" style="padding:34px 34px 30px;text-align:${align};font-family:${font};color:${BODY}">${inner}</td></tr>`
    + `<tr><td align="center" bgcolor="#F9FAFB" style="padding:26px 20px;border-top:1px solid #E5E7EB;text-align:center;font-family:${font}"><div dir="${dir}" style="font-size:14px;font-weight:700;line-height:1.6;color:${INK}">${esc(company)}</div>`
    + `<div dir="ltr" style="margin:12px 0 6px;font-size:13px;line-height:2.3"><a href="https://wa.me/971585144005" style="${link}">${ar ? 'واتساب' : 'WhatsApp'}</a><a dir="ltr" href="tel:+971525949522" style="${link}">+971 52 594 9522</a><a dir="ltr" href="mailto:support@truthfulclearance.com" style="${link}">support@truthfulclearance.com</a></div>`
    + `<div dir="${dir}" style="font-size:12px;line-height:1.9;color:#6B7280"><a href="https://www.google.com/maps/search/?api=1&amp;query=Al+Qusais+Plaza+Dubai" style="color:#6B7280;text-decoration:none">${ar ? 'القصيص بلازا، دبي' : 'Al Qusais Plaza, Dubai'}</a> &nbsp;·&nbsp; <a href="https://truthfulclearance.com/privacy" style="color:#6B7280;text-decoration:none">${privacy}</a></div>`
    + `<div dir="${dir}" style="margin-top:10px;font-size:11px;line-height:1.7;color:#9CA3AF">${WHY[lang]}</div></td></tr>`
    + `</table><!--[if mso]></td></tr></table><![endif]--></td></tr></table></body></html>`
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
    html: layout(env, l, 'dubai', `${ui.h(c.t)}${ui.p(c.b)}${ui.code(code)}`),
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
      html: layout(env, lang, 'reminder', `${ui.badge(iv.test)}${ui.h(r.t)}${ui.p(fill(r.b, { n: d.number, amt: aed }))}${bank}${ui.btn(r.btn, APP)}`),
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
    html: layout(env, lang, kind === 'documents_needed' ? 'docs' : kind === 'completed' ? 'completed' : kind === 'under_review' ? 'review' : 'request',
      `${ui.h(c.t)}${ui.rows([[C.invoice.req, rtitle], ['#', ref8]])}${ui.p(c.b)}${ui.list(docs.map(label))}${btn ? ui.btn(btn, APP) : ''}`),
    text: `${c.t}. ${c.b}`,
    template: { kind, params: { request_ref: ref8, request_title_ar: String(title.ar ?? ''), request_title_en: String(title.en ?? ''), documents: docs.map((x) => (ar ? x.label_ar : x.label_en)).join('\n'), app_url: env.APP_URL ?? 'https://truthfulclearance.com' } },
  }
}

/** Brevo templates (kind × language) from the same layout and wording as the built-in HTML; the dynamic parts are Brevo params. */
export type BrevoTemplate = { kind: MailKind; lang: Lang; name: string; subject: string; html: string }
export function brevoTemplates(): BrevoTemplate[] {
  const env = {} as Env, p = (k: string) => `{{ params.${k} }}`, out: BrevoTemplate[] = []
  for (const lang of Object.keys(COPY) as Lang[]) {
    const C = COPY[lang], ar = RTL.has(lang), iv = C.invoice, title = p(ar ? 'request_title_ar' : 'request_title_en')
    const add = (kind: MailKind, subject: string, header: Header, inner: string) => out.push({ kind, lang, name: `APP · ${kind} · ${lang.toUpperCase()}`, subject, html: layout(env, lang, header, inner) })
    const info = ui.rows([[iv.req, title], ['#', p('request_ref')]])
    add('welcome', C.welcome.s, 'welcome', `${ui.h(C.welcome.t)}${ui.p(C.welcome.b)}${ui.btn(C.welcome.btn, p('confirm_url'))}`)
    add('confirmed', C.confirmed.s, 'confirmed', `${ui.h(C.confirmed.t)}${ui.p(C.confirmed.lead, 'font-weight:600')}${ui.steps(C.confirmed.steps)}${ui.btn(C.confirmed.btn, p('app_url'))}`)
    add('request_received', C.received.s, 'request', `${ui.h(C.received.t)}${info}${ui.p(C.received.b)}`)
    add('documents_needed', C.docs.s, 'docs', `${ui.h(C.docs.t)}${info}${ui.p(C.docs.b)}${ui.p(p('documents'), `white-space:pre-line;font-weight:600;color:${INK}`)}`)
    add('under_review', C.review.s, 'review', `${ui.h(C.review.t)}${info}${ui.p(C.review.b)}${ui.btn(C.review.btn, p('app_url'))}`)
    add('completed', C.done.s, 'completed', `${ui.h(C.done.t)}${info}${ui.p(C.done.b)}${ui.btn(C.done.btn, p('app_url'))}`)
    add('invoice', fill(iv.s, { n: p('invoice_number') }), 'invoice', `${ui.badge(iv.test)}${ui.h(iv.t)}${ui.rows([[iv.req, title], [iv.inv, p('invoice_number')], [iv.amt, p('amount'), true]])}${ui.p(iv.pay)}${ui.p(p('payment_note'), 'font-size:13px;color:#555')}${ui.p(iv.gov, 'font-size:13px;color:#555')}`)
    const r = C.reminder
    add('payment_reminder', fill(r.s, { n: p('invoice_number') }), 'reminder', `${ui.badge(iv.test)}${ui.h(r.t)}${ui.p(fill(r.b, { n: p('invoice_number'), amt: p('amount') }))}${ui.p(p('payment_note'), 'font-size:13px;color:#555')}${ui.btn(r.btn, p('app_url'))}`)
  }
  return out
}

const BAD: Record<Lang, [string, string]> = {
  ar: ['الرابط غير صالح أو منتهي', 'اطلب إيميل تأكيد جديدًا من التطبيق.'],
  en: ['This link is invalid or has expired', 'Request a new confirmation email from the app.'],
  ru: ['Ссылка недействительна или устарела', 'Запросите новое письмо с подтверждением в приложении.'],
  zh: ['链接无效或已过期', '请在应用中重新获取确认邮件。'],
  fr: ['Lien invalide ou expiré', 'Demandez un nouvel e-mail de confirmation depuis l’application.'],
  ur: ['لنک درست نہیں یا ختم ہو چکا ہے', 'ایپ سے نیا تصدیقی ای میل منگوائیں۔'],
}
/** The page the confirmation link opens: same design as the emails, in the browser's language (Accept-Language). */
export function confirmPage(env: Env, acceptLanguage: string | undefined, ok: boolean): string {
  const l = langOf((acceptLanguage ?? '').split(',')[0]?.trim().slice(0, 2).toLowerCase()), c = COPY[l].confirmed
  return ok
    ? layout(env, l, 'confirmed', `${ui.h(c.t)}${ui.p(c.lead, 'font-weight:600')}${ui.steps(c.steps)}${ui.btn(c.btn, APP)}`).replace('<head>', `<head><meta http-equiv="refresh" content="5;url=${APP}">`) // back to the app on its own
    : layout(env, l, 'dubai', `${ui.h(BAD[l][0])}${ui.p(BAD[l][1])}${ui.btn(c.btn, APP)}`)
}
