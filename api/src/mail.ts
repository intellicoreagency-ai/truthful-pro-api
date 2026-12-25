import type { Env } from './types'
import { COPY, RTL, fill, langOf, type Lang } from './mailtext'
import { hmacHex, newId, openText, randomToken, sha256Hex, sealText } from './crypto'

// Customer email: a welcome email (with the confirmation link) first, then the invoice when the customer starts the transaction.
// Nothing is sent unless EMAIL_MODE is configured ('brevo'); tests use 'capture'. Invoices go only to a CONFIRMED address.
export type Mail = { to: string; subject: string; html: string; text: string; lang?: string; template?: { kind: MailKind; params: Record<string, string | boolean> } }
export type MailKind = 'welcome' | 'confirm_reminder' | 'confirmed' | 'code' | 'email_change_alert' | 'request_received' | 'documents_needed' | 'documents_received' | 'quote_sent' | 'government_fees' | 'invoice' | 'payment_reminder' | 'receipt_rejected' | 'payment_received' | 'under_review' | 'submitted' | 'status_update' | 'completed' | 'review_request' | 'renewal_reminder'
type JourneyKind = Exclude<MailKind, 'welcome' | 'confirm_reminder' | 'confirmed' | 'code' | 'email_change_alert' | 'invoice' | 'payment_reminder'>
const LANGS = ['ar', 'en', 'ur', 'fr', 'ru', 'zh'] as const // Brevo template order within each kind
/** The 20 kinds in Brevo order: kind i, language j -> template 190 + 6i + j (190..309, all inactive until activated in Brevo). */
export const MAIL_KINDS: MailKind[] = ['welcome', 'confirm_reminder', 'confirmed', 'code', 'email_change_alert', 'request_received', 'documents_needed', 'documents_received', 'quote_sent', 'government_fees', 'invoice', 'payment_reminder', 'receipt_rejected', 'payment_received', 'under_review', 'submitted', 'status_update', 'completed', 'review_request', 'renewal_reminder']
export const DEFAULT_EMAIL_TEMPLATES: Record<MailKind, Record<string, number>> = Object.fromEntries(
  MAIL_KINDS.map((kind, i) => [kind, Object.fromEntries(LANGS.map((lang, j) => [lang, 190 + i * 6 + j]))]),
) as Record<MailKind, Record<string, number>>
export const mailbox: Mail[] = [] // 'capture' mode only (never used in production)

export const emailMode = (env: Env): 'none' | 'brevo' | 'capture' =>
  env.EMAIL_MODE === 'brevo' && env.BREVO_API_KEY && env.EMAIL_FROM ? 'brevo' : env.EMAIL_MODE === 'capture' && env.ENVIRONMENT !== 'production' ? 'capture' : 'none'

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string))
export const validEmail = (e: unknown): e is string => typeof e === 'string' && e.length <= 120 && /^[^\s@<>"',;:()\[\]\\]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/.test(e)

/** Brevo template id for this kind in this language: EMAIL_TEMPLATES (JSON) overrides first
 *  (client language, then Arabic, then English), otherwise the built-in 190-309 defaults. */
export function brevoTemplateId(env: Env, kind: MailKind, lang?: string): number {
  const l = langOf(lang)
  try {
    const t = (JSON.parse(env.EMAIL_TEMPLATES ?? '{}') as Record<string, Record<string, number>>)[kind]
    for (const k of [l, 'ar', 'en']) { const id = Number(t?.[k]); if (Number.isInteger(id) && id > 0) return id }
  } catch { /* bad JSON: use the defaults */ }
  return DEFAULT_EMAIL_TEMPLATES[kind][l] ?? DEFAULT_EMAIL_TEMPLATES[kind].ar!
}
const appUrl = (env: Env) => env.APP_URL ?? 'https://app.truthfulclearance.com'
const aed = (fils: number) => `AED ${(fils / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

async function transmit(env: Env, m: Mail): Promise<boolean> {
  const mode = emailMode(env)
  if (mode === 'capture') { mailbox.push(m); return true }
  if (mode !== 'brevo') return false
  try {
    const r = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST', headers: { 'api-key': env.BREVO_API_KEY as string, 'content-type': 'application/json', accept: 'application/json' },
      // If the owner edits the design in Brevo (a transactional template id is configured), use it with the data as parameters; otherwise send the built-in HTML.
      body: JSON.stringify((() => { const tid = m.template ? brevoTemplateId(env, m.template.kind, m.lang) : NaN
        return Number.isInteger(tid) && tid > 0 && m.template ? { to: [{ email: m.to }], templateId: tid, params: m.template.params } : { sender: { email: env.EMAIL_FROM, name: env.EMAIL_FROM_NAME ?? env.COMPANY_NAME_EN }, to: [{ email: m.to }], subject: m.subject, htmlContent: m.html, textContent: m.text } })()),
      signal: AbortSignal.timeout(15000),
    })
    return r.ok
  } catch { return false }
}


const APP = 'https://app.truthfulclearance.com'
type Header = 'dubai' | 'welcome' | 'confirmed' | 'request' | 'docs' | 'invoice' | 'review' | 'completed' | 'reminder'
// One complete email per app language (see mailtext.ts). Cairo for Arabic/Urdu and Latin text; web fonts load in Apple Mail and most apps, other clients fall back to the system font of the language.
const FONT = "'Cairo','Segoe UI',Tahoma,'Noto Sans Arabic','Noto Sans SC','PingFang SC','Microsoft YaHei','Helvetica Neue',Arial,sans-serif"
const GOLD = '#D3AD4D'
const INK = '#111C2C'
const ui = {
  h: (t: string) => `<h1 style="margin:0 0 14px;font-family:${FONT};font-size:30px;font-weight:800;color:#725619;line-height:1.35">${esc(t)}</h1>`,
  p: (t: string, extra = '') => `<p style="margin:0 0 18px;font-size:16px;color:#394656;line-height:1.8;${extra}">${esc(t)}</p>`,
  btn: (t: string, url: string) => `<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:18px 0 0"><tr><td align="center" bgcolor="${GOLD}" style="border-radius:24px"><a href="${esc(url)}" target="_blank" style="display:block;padding:10px 18px;font-size:15px;font-weight:700;line-height:1.5;color:#201809;text-decoration:none">${esc(t)}</a></td></tr></table>`,
  badge: (t: string) => `<p style="margin:0 0 14px"><span style="display:inline-block;padding:5px 12px;border:1px solid #E4C0B1;border-radius:4px;background:#FFF4EF;color:#873B28;font-size:12px;font-weight:700">${esc(t)}</span></p>`,
  steps: (items: readonly string[]) => `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 10px">${items.map((x, i) => `<tr><td width="42" valign="top" style="padding:8px 0"><span style="display:inline-block;width:28px;height:28px;line-height:28px;text-align:center;border-radius:4px;background:#E9EDF3;color:${INK};font-size:13px;font-weight:800">${String(i + 1).padStart(2, '0')}</span></td><td valign="top" style="padding:8px 0;font-size:15px;color:#394656;line-height:1.7">${esc(x)}</td></tr>`).join('')}</table>`,
  rows: (items: [string, string, boolean?][]) => `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 20px;border:1px solid #DDE3EA;border-radius:6px;background:#F4F6F9">${items.map(([k, v, hl], i) => `<tr><td style="padding:10px 12px;font-size:13px;line-height:1.5;color:#4D5869;${i ? 'border-top:1px solid #DDE3EA' : ''}">${esc(k)}</td><td style="padding:10px 12px;font-size:${hl ? 19 : 15}px;line-height:1.5;color:${INK};font-weight:800;overflow-wrap:anywhere;${i ? 'border-top:1px solid #DDE3EA' : ''}"><bdi dir="${hl || /^[#A-Z0-9-]+$/.test(v) ? 'ltr' : 'auto'}">${esc(v)}</bdi></td></tr>`).join('')}</table>`,
  list: (items: string[]) => items.length ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 14px;border:1px solid #DFCCA3;border-radius:6px;background:#FFFBF3">${items.map((x, i) => `<tr><td style="padding:11px 14px;font-size:15px;color:${INK};line-height:1.6;${i ? 'border-top:1px solid #EDE0C5' : ''}">${esc(x)}</td></tr>`).join('')}</table>` : '',
  code: (value: string) => `<div dir="ltr" style="padding:16px 8px;border:1px solid #DDE3EA;border-radius:6px;background:#F4F6F9;font-family:Consolas,monospace;font-size:30px;letter-spacing:5px;font-weight:800;color:${INK};text-align:center">${esc(value)}</div>`,
}
const layout = (env: Env, lang: Lang, header: Header, inner: string): string => {
  const rtl = RTL.has(lang), dir = rtl ? 'rtl' : 'ltr', align = rtl ? 'right' : 'left'
  const ar = lang === 'ar'
  const company = ar ? env.COMPANY_NAME_AR ?? 'تروثفل لخدمات التخليص ذ.م.م' : env.COMPANY_NAME_EN ?? 'Truthful Clearance Services LLC'
  const privacy = { ar: 'الخصوصية', en: 'Privacy', ru: 'Конфиденциальность', zh: '隐私政策', fr: 'Confidentialité', ur: 'رازداری' }[lang]
  const font = rtl ? FONT : lang === 'zh' ? FONT : "'Inter','Segoe UI',Arial,sans-serif"
  return `<!DOCTYPE html><html lang="${lang}" dir="${dir}"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><style>@media screen and (max-width:480px){.mail-pad{padding:24px 18px!important}.brand-pad{padding:14px 18px!important}}</style><link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;700;800&amp;family=Inter:wght@400;700;800&amp;display=swap" rel="stylesheet"><title>Truthful Clearance</title></head>`
    + `<body style="margin:0;padding:0;background:#E9EDF3;font-family:${FONT};-webkit-text-size-adjust:100%"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#E9EDF3"><tr><td align="center" style="padding:18px 8px">`
    + `<!--[if mso]><table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]--><table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#FFFFFF" style="max-width:600px;border:1px solid #DDE3EA;font-family:${FONT}">`
    + `<tr><td bgcolor="${INK}" style="line-height:0;border-bottom:3px solid ${GOLD}"><img src="${APP}/email/header-${header}.jpg" width="600" alt="Truthful Clearance Services LLC" style="display:block;width:100%;max-width:600px;height:auto;border:0"></td></tr>`
    + `<tr><td bgcolor="#F8F7F3" style="padding:22px 18px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#FFFFFF" style="border:1px solid #E6D8B6;border-radius:12px"><tr><td class="mail-pad" dir="${dir}" align="${align}" style="padding:24px 26px;text-align:${align};font-family:${font}">${inner}</td></tr></table></td></tr>`
    + `<tr><td class="mail-pad" dir="${dir}" align="center" bgcolor="#171514" style="padding:18px 12px;border-top:3px solid ${GOLD};color:#FFFFFF;font-size:13px;line-height:1.8;font-family:${font}"><strong style="color:#E1C272">${esc(company)}</strong><br>`
    + `<a dir="ltr" href="mailto:support@truthfulclearance.com" style="color:#FFFFFF;text-decoration:underline">support@truthfulclearance.com</a> &nbsp;·&nbsp; <a dir="ltr" href="tel:+971525949522" style="color:#FFFFFF;text-decoration:underline">+971 52 594 9522</a><br>`
    + `<a href="https://wa.me/971585144005" style="color:#FFFFFF;text-decoration:underline"><img src="${APP}/email/whatsapp-icon.png" width="15" height="15" alt="" style="border:0;vertical-align:middle"> ${ar ? 'واتساب' : 'WhatsApp'}</a> &nbsp;·&nbsp; <a href="https://www.google.com/maps/search/?api=1&amp;query=Al+Qusais+Plaza+Dubai" style="color:#FFFFFF;text-decoration:underline">${ar ? 'القصيص بلازا، دبي' : 'Al Qusais Plaza, Dubai'}</a> &nbsp;·&nbsp; <a href="https://truthfulclearance.com/privacy" style="color:#FFFFFF;text-decoration:underline">${privacy}</a></td></tr>`
    + `</table><!--[if mso]></td></tr></table><![endif]--></td></tr></table></body></html>`
}

/** Sets the customer's email and queues the welcome email that carries the confirmation link.
 *  First address: stored at once, unconfirmed (login/reset wait for confirmation).
 *  Changing an existing address: the new one stays PENDING — the old address remains the
 *  login/reset address until the new one confirms, and a verified old address is notified.
 *  A stolen session therefore cannot silently move the account to an attacker's inbox.
 *  Returns 'pending' when a change is awaiting confirmation. */
export async function setCustomerEmail(env: Env, userId: string, email: string): Promise<'set' | 'pending'> {
  const token = randomToken(32), now = Date.now(), lower = email.trim().toLowerCase()
  const emailHash = await hmacHex(env.PEPPER, `email:${lower}`) // lets the customer sign in with this email (POST /v1/auth/login)
  const taken = await env.DB.prepare('SELECT id FROM users WHERE (email_hash=? OR pending_email_hash=?) AND id!=? AND deleted_at IS NULL').bind(emailHash, emailHash, userId).first()
  if (taken) throw new Error('email_taken')
  const cur = await env.DB.prepare('SELECT email_enc,email_hash,email_verified_at,language,email_lang FROM users WHERE id=? AND deleted_at IS NULL').bind(userId)
    .first<{ email_enc: string | null; email_hash: string | null; email_verified_at: number | null; language: string; email_lang: string | null }>()
  const queueWelcome = [
    env.DB.prepare("DELETE FROM email_outbox WHERE user_id=? AND kind IN ('welcome','confirm_reminder')").bind(userId), // a fresh confirmation email must queue even if an earlier welcome was sent
    env.DB.prepare("INSERT OR IGNORE INTO email_outbox (id,user_id,kind,ref_id,created_at) VALUES (?,?,'welcome','',?)").bind(newId(), userId, now),
    // one reminder 24h later; skipped at send time if the address was confirmed by then
    env.DB.prepare("INSERT OR IGNORE INTO email_outbox (id,user_id,kind,ref_id,created_at,due_at) VALUES (?,?,'confirm_reminder','',?,?)").bind(newId(), userId, now, now + 86400000),
  ]
  if (!cur?.email_enc || cur.email_hash === emailHash) {
    if (cur?.email_enc && cur.email_verified_at) { // same, already confirmed: nothing to do but drop any pending change
      await env.DB.prepare('UPDATE users SET pending_email_enc=NULL, pending_email_hash=NULL, pending_email_token_hash=NULL, pending_email_expires=NULL WHERE id=?').bind(userId).run()
      return 'set'
    }
    await env.DB.batch([
      env.DB.prepare('UPDATE users SET email_enc=?, email_hash=?, email_verified_at=NULL, email_token_hash=?, email_token_expires=?, pending_email_enc=NULL, pending_email_hash=NULL, pending_email_token_hash=NULL, pending_email_expires=NULL WHERE id=?').bind(await sealText(env.DATA_KEY, `user-email:${userId}`, lower), emailHash, await sha256Hex(token), now + 7 * 86400000, userId),
      ...queueWelcome,
    ])
    pendingToken.set(userId, token) // the raw token lives only until the welcome email is composed
    await flushUser(env, userId)
    return 'set'
  }
  await env.DB.batch([
    env.DB.prepare('UPDATE users SET pending_email_enc=?, pending_email_hash=?, pending_email_token_hash=?, pending_email_expires=? WHERE id=?')
      .bind(await sealText(env.DATA_KEY, `user-email:${userId}`, lower), emailHash, await sha256Hex(token), now + 7 * 86400000, userId),
    ...queueWelcome,
  ])
  pendingToken.set(userId, token)
  await flushUser(env, userId) // confirmation link goes to the NEW address
  if (cur.email_verified_at) await notifyEmailChange(env, userId, cur, lower).catch(() => null) // and a warning to the verified OLD address
  return 'pending'
}

/** Security notice to the current (verified) address when an email change is requested. No link: the old address keeps working until the new one confirms. */
async function notifyEmailChange(env: Env, userId: string, cur: { email_enc: string | null; language: string; email_lang: string | null }, newEmail: string): Promise<void> {
  if (emailMode(env) === 'none' || !cur.email_enc) return
  const to = await openText(env.DATA_KEY, `user-email:${userId}`, cur.email_enc)
  const l = langOf(cur.email_lang ?? cur.language), c = COPY[l].emailChange
  const body = `${c.b} ${to} -> ${newEmail}`
  await transmit(env, {
    to, lang: l, subject: c.s,
    html: layout(env, l, 'dubai', `${ui.h(c.t)}${ui.p(body)}${ui.btn(c.btn, appUrl(env))}`), text: body,
    template: { kind: 'email_change_alert', params: { old_email: to, new_email: newEmail, secure_account_url: appUrl(env) } },
  })
}
const pendingToken = new Map<string, string>()

/** One-time code email (password reset), in the customer's language. Returns false when email is not configured or the send failed. */
export async function sendCodeEmail(env: Env, to: string, lang: string, code: string): Promise<boolean> {
  const l = langOf(lang), c = COPY[l].code
  return transmit(env, {
    to, lang: l, subject: fill(c.s, { code }),
    html: layout(env, l, 'dubai', `${ui.h(c.t)}${ui.p(c.b)}${ui.code(code)}`),
    text: `${c.t}: ${code}`,
    template: { kind: 'code', params: { code } },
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
  // A pending change confirms first: only now does the new address replace the old login/reset address.
  const p = await env.DB.prepare('SELECT id,pending_email_enc,pending_email_hash FROM users WHERE pending_email_token_hash=? AND pending_email_expires>? AND deleted_at IS NULL').bind(h, Date.now())
    .first<{ id: string; pending_email_enc: string; pending_email_hash: string }>()
  if (p) {
    const taken = await env.DB.prepare('SELECT id FROM users WHERE email_hash=? AND id!=? AND deleted_at IS NULL').bind(p.pending_email_hash, p.id).first()
    if (taken) { await env.DB.prepare('UPDATE users SET pending_email_enc=NULL, pending_email_hash=NULL, pending_email_token_hash=NULL, pending_email_expires=NULL WHERE id=?').bind(p.id).run(); return false }
    const r = await env.DB.prepare('UPDATE users SET email_enc=?, email_hash=?, email_verified_at=?, email_token_hash=NULL, pending_email_enc=NULL, pending_email_hash=NULL, pending_email_token_hash=NULL, pending_email_expires=NULL WHERE id=? AND pending_email_token_hash=?')
      .bind(p.pending_email_enc, p.pending_email_hash, Date.now(), p.id, h).run()
    if (!r.meta.changes) return false
    await flushUser(env, p.id).catch(() => null)
    await sendConfirmedMail(env, p.id).catch(() => null)
    return true
  }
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
    template: { kind: 'confirmed', params: { app_url: appUrl(env) } },
  })
}

type Row = { id: string; kind: string; ref_id: string; attempts: number }
/** Sends this customer's queued emails in order: welcome first, then invoices (only to a confirmed address). Failures stay queued for the retry job. */
export async function flushUser(env: Env, userId: string): Promise<void> {
  if (emailMode(env) === 'none') return
  const u = await env.DB.prepare('SELECT email_enc,pending_email_enc,email_verified_at,language,email_lang FROM users WHERE id=? AND deleted_at IS NULL').bind(userId).first<{ email_enc: string | null; pending_email_enc: string | null; email_verified_at: number | null; language: string; email_lang: string | null }>()
  if (!u?.email_enc && !u?.pending_email_enc) return
  const to = u.email_enc ? await openText(env.DATA_KEY, `user-email:${userId}`, u.email_enc) : ''
  // The welcome/confirmation email goes to the pending address when a change is awaiting confirmation; everything else to the current address.
  const welcomeTo = u.pending_email_enc ? await openText(env.DATA_KEY, `user-email:${userId}`, u.pending_email_enc) : to
  const rows = (await env.DB.prepare("SELECT id,kind,ref_id,attempts FROM email_outbox WHERE user_id=? AND status='pending' AND attempts<6 AND due_at<=? ORDER BY CASE kind WHEN 'welcome' THEN 0 ELSE 1 END, created_at").bind(userId, Date.now()).all<Row>()).results
  for (const row of rows) {
    if (row.kind !== 'welcome' && row.kind !== 'confirm_reminder' && !u.email_verified_at) continue // wait until the address is confirmed
    const lang = langOf(u.email_lang ?? u.language)
    // the 24h reminder only goes to an address still unconfirmed (a pending change counts as unconfirmed)
    const confirmed = u.pending_email_enc ? false : !!u.email_verified_at
    const mail = row.kind === 'confirm_reminder' && confirmed ? null
      : row.kind === 'welcome' || row.kind === 'confirm_reminder' ? await welcomeMail(env, userId, welcomeTo, lang, row.kind)
      : row.kind === 'invoice' ? await invoiceMail(env, userId, row.ref_id, to, lang)
      : row.kind === 'payment_reminder' ? await invoiceMail(env, userId, row.ref_id, to, lang, true)
      : await journeyMail(env, row.kind as JourneyKind, row.ref_id, to, lang)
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


async function welcomeMail(env: Env, userId: string, to: string, lang: Lang, kind: 'welcome' | 'confirm_reminder' = 'welcome'): Promise<Mail | null> {
  let token = pendingToken.get(userId)
  if (!token) { // retry after a restart: issue a fresh confirmation link
    token = randomToken(32)
    const pend = await env.DB.prepare('SELECT pending_email_enc FROM users WHERE id=?').bind(userId).first<{ pending_email_enc: string | null }>()
    if (pend?.pending_email_enc) await env.DB.prepare('UPDATE users SET pending_email_token_hash=?, pending_email_expires=? WHERE id=?').bind(await sha256Hex(token), Date.now() + 7 * 86400000, userId).run()
    else await env.DB.prepare('UPDATE users SET email_token_hash=?, email_token_expires=? WHERE id=? AND email_verified_at IS NULL').bind(await sha256Hex(token), Date.now() + 7 * 86400000, userId).run()
  }
  const base = (env.PUBLIC_BASE_URL ?? '').replace(/\/$/, '')
  const link = `${base}/v1/email/confirm?token=${encodeURIComponent(token)}`
  pendingToken.delete(userId)
  const c = kind === 'confirm_reminder' ? COPY[lang].confirmReminder : COPY[lang].welcome
  return {
    to, lang, subject: c.s,
    html: layout(env, lang, 'welcome', `${ui.h(c.t)}${ui.p(c.b)}${ui.btn(c.btn, link)}`),
    text: `${c.t} ${c.b} ${link}`,
    template: { kind, params: { confirm_url: link } },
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
  const params = { invoice_ref: d.number, invoice_number: d.number, amount: aed, request_title_ar: String(title.ar ?? ''), request_title_en: String(title.en ?? ''), payment_note: env.COMPANY_PAYMENT_NOTE ?? '' }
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

/** App journey email for one request. `ref` identifies the event (unique per event: the outbox
 *  ignores a second insert with the same kind+ref, so retries never double-send); `dueAt` delays it.
 *  Sent to a confirmed address only (flushUser holds it until then). */
export async function enqueueJourneyEmail(env: Env, requestId: string, kind: JourneyKind, ref?: string, dueAt = 0): Promise<void> {
  const r = await env.DB.prepare('SELECT user_id FROM requests WHERE id=? AND deleted_at IS NULL').bind(requestId).first<{ user_id: string }>()
  if (!r) return
  const refId = ref ?? (kind === 'request_received' || kind === 'review_request' ? requestId : `${requestId}:${Date.now()}`)
  await env.DB.prepare('INSERT OR IGNORE INTO email_outbox (id,user_id,kind,ref_id,created_at,due_at) VALUES (?,?,?,?,?,?)').bind(newId(), r.user_id, kind, refId, Date.now(), dueAt).run()
  await flushUser(env, r.user_id).catch(() => null)
}

/** Status / next-step wording for status_update + submitted, in all six client languages. */
const STATUS_TEXT: Record<string, Record<Lang, [string, string]>> = {
  ready_for_authority: {
    ar: ['جاهز للتقديم للجهة', 'نقدّم معاملتك للجهة المختصة'], en: ['Ready to submit to the authority', 'We submit your transaction to the authority'],
    ur: ['ادارے میں جمع کرانے کے لیے تیار', 'ہم آپ کا معاملہ ادارے میں جمع کراتے ہیں'], fr: ['Prêt à déposer auprès de l’autorité', 'Nous déposons votre dossier auprès de l’autorité'],
    ru: ['Готово к подаче в орган', 'Мы подаём ваше дело в орган'], zh: ['准备提交至相关部门', '我们将您的业务提交至相关部门'],
  },
  authority: {
    ar: ['مقدّمة رسميًا للجهة', 'المتابعة حتى الإصدار'], en: ['Officially submitted to the authority', 'Follow-up until issuance'],
    ur: ['ادارے میں باضابطہ جمع', 'اجرا تک پیروی'], fr: ['Déposé officiellement auprès de l’autorité', 'Suivi jusqu’à l’émission'],
    ru: ['Официально подано в орган', 'Сопровождение до выдачи'], zh: ['已正式提交至相关部门', '跟进直至签发'],
  },
  decision: {
    ar: ['بانتظار قرار الجهة', 'نسجّل القرار ونعلمك فور صدوره'], en: ['Waiting for the authority’s decision', 'We record the decision and tell you as soon as it is issued'],
    ur: ['ادارے کے فیصلے کا انتظار', 'فیصلہ آتے ہی ہم اطلاع دیں گے'], fr: ['En attente de la décision de l’autorité', 'Nous enregistrons la décision et vous informons dès son émission'],
    ru: ['Ожидание решения органа', 'Мы зафиксируем решение и сообщим сразу после его вынесения'], zh: ['等待相关部门决定', '决定作出后我们立即通知您'],
  },
  rejected: {
    ar: ['لم تُقبل المعاملة', 'تواصل معنا لمعرفة السبب وخيارات التسوية'], en: ['The transaction was not accepted', 'Contact us for the reason and the settlement options'],
    ur: ['معاملہ قبول نہیں ہوا', 'وجہ اور تصفیے کے اختیارات کے لیے رابطہ کریں'], fr: ['La démarche n’a pas été acceptée', 'Contactez-nous pour le motif et les options de règlement'],
    ru: ['Заявка не принята', 'Свяжитесь с нами, чтобы узнать причину и варианты урегулирования'], zh: ['业务未被接受', '请联系我们了解原因和处理方案'],
  },
  cancelled: {
    ar: ['أُلغيت المعاملة', 'تواصل معنا لأي استفسار أو تسوية'], en: ['The transaction was cancelled', 'Contact us for any question or settlement'],
    ur: ['معاملہ منسوخ ہو گیا', 'کسی سوال یا تصفیے کے لیے رابطہ کریں'], fr: ['La démarche a été annulée', 'Contactez-nous pour toute question ou règlement'],
    ru: ['Заявка отменена', 'Свяжитесь с нами по любому вопросу или урегулированию'], zh: ['业务已取消', '如有疑问或需处理，请联系我们'],
  },
}

/** Built-in HTML in the customer's language; the Brevo template for the kind is fed with the same params.
 *  Returns null to skip an email whose moment has passed (answered, superseded, verified, renewed...). */
async function journeyMail(env: Env, kind: JourneyKind, ref: string, to: string, lang: Lang): Promise<Mail | null> {
  const parts = ref.split(':')
  const requestId = parts[0] as string
  const r = await env.DB.prepare('SELECT data,status,expires_at FROM requests WHERE id=? AND deleted_at IS NULL').bind(requestId).first<{ data: string; status: string; expires_at: number | null }>()
  if (!r) return null
  if (kind === 'documents_needed' && r.status !== 'needs_documents') return null // already answered: nothing to ask
  if (kind === 'review_request' && r.status !== 'completed') return null // reopened since: no review ask
  let d: any = {}; try { d = JSON.parse(r.data) } catch { /* */ }
  const title = d.title ?? {}
  const C = COPY[lang], rtl = RTL.has(lang)
  const ref8 = requestId.slice(0, 8).toUpperCase()
  const rtitle = String((rtl ? title.ar : title.en) ?? title.en ?? title.ar ?? '')
  const params: Record<string, string> = { request_ref: ref8, request_title_ar: String(title.ar ?? ''), request_title_en: String(title.en ?? ''), app_url: appUrl(env) }
  let c: { s: string; t: string; b: string; btn?: string }
  let btnUrl = appUrl(env)
  const docs = kind === 'documents_needed'
    ? (await env.DB.prepare('SELECT label_ar,label_en,note_ar,note_en FROM missing_documents WHERE request_id=? AND resolved_at IS NULL ORDER BY created_at').bind(requestId).all<{ label_ar: string; label_en: string; note_ar: string; note_en: string }>()).results
    : []
  const label = (x: { label_ar: string; label_en: string; note_ar: string; note_en: string }) => { const n = rtl ? x.note_ar : x.note_en; return `${rtl ? x.label_ar : x.label_en}${n ? ` — ${n}` : ''}` }
  if (docs.length) params.documents = docs.map((x) => (rtl ? x.label_ar : x.label_en)).join('\n')
  switch (kind) {
    case 'request_received': c = C.received; break
    case 'documents_needed': c = C.docs; params.documents = params.documents ?? ''; break
    case 'documents_received': c = C.docsReceived; break
    case 'under_review': c = C.review; break
    case 'completed': c = C.done; params.document = rtitle; break
    case 'quote_sent': {
      const q = await env.DB.prepare('SELECT status,total_fils FROM quotes WHERE id=? AND request_id=?').bind(parts[2] ?? '', requestId).first<{ status: string; total_fils: number }>()
      if (!q || !['issued', 'accepted'].includes(q.status)) return null // superseded/declined quote: the newer one speaks
      c = C.quote; params.service_fee = aed(q.total_fils); break
    }
    case 'government_fees': {
      if (parts[1] === 'gov') { // one stage of the staged government fees
        const g = await env.DB.prepare('SELECT status,amount_fils,pay_url,label_ar,label_en FROM gov_payments WHERE id=? AND request_id=?').bind(parts[2] ?? '', requestId).first<{ status: string; amount_fils: number; pay_url: string | null; label_ar: string; label_en: string }>()
        if (!g || ['cancelled', 'verified'].includes(g.status)) return null
        params.gov_amount = aed(g.amount_fils); params.gov_payment_url = g.pay_url ?? appUrl(env); params.label = rtl ? g.label_ar : g.label_en
      } else { // the single government fee attached to the accepted quote
        const q = await env.DB.prepare('SELECT gov_fils,gov_pay_url FROM quotes WHERE id=? AND request_id=?').bind(parts[2] ?? '', requestId).first<{ gov_fils: number; gov_pay_url: string | null }>()
        if (!q || q.gov_fils <= 0) return null
        params.gov_amount = aed(q.gov_fils); params.gov_payment_url = q.gov_pay_url ?? appUrl(env)
      }
      c = C.govFees; btnUrl = params.gov_payment_url; break
    }
    case 'receipt_rejected':
    case 'payment_received': {
      // ref: request:(payment|authority|gov):entityId:decisionTime — re-check the entity still says so
      const table = parts[1] === 'payment' ? 'payments' : parts[1] === 'authority' ? 'authority_payments' : 'gov_payments'
      const row = await env.DB.prepare(`SELECT status,amount_fils FROM ${table} WHERE id=? AND request_id=?`).bind(parts[2] ?? '', requestId).first<{ status: string; amount_fils: number }>()
      const want = kind === 'receipt_rejected' ? ['rejected'] : ['approved', 'verified']
      if (!row || !want.includes(row.status)) return null
      c = kind === 'receipt_rejected' ? C.receiptRejected : C.paymentReceived
      params.amount = aed(row.amount_fils); break
    }
    case 'submitted': {
      c = C.submitted
      const [status, next] = STATUS_TEXT.authority![lang]; params.status = status; params.next_step = next; break
    }
    case 'status_update': {
      const st = STATUS_TEXT[parts[1] ?? '']
      if (!st) return null
      c = C.statusUpdate
      const [status, next] = st[lang]; params.status = status; params.next_step = next; break
    }
    case 'review_request':
      c = C.reviewReq; params.review_url = env.REVIEW_URL ?? appUrl(env); btnUrl = params.review_url; break
    case 'renewal_reminder': {
      if (!r.expires_at) return null
      const renewed = await env.DB.prepare("SELECT 1 y FROM requests WHERE renewal_of=? AND deleted_at IS NULL AND status NOT IN ('cancelled','rejected')").bind(requestId).first()
      if (renewed) return null // already renewing: no nag
      c = C.renewal
      const locale = { ar: 'ar-AE', en: 'en-GB', ur: 'ur-PK', fr: 'fr-FR', ru: 'ru-RU', zh: 'zh-CN' }[lang]
      params.expiry_date = new Date(r.expires_at).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Dubai' })
      break
    }
    default: return null
  }
  const header: Header = kind === 'documents_needed' || kind === 'documents_received' ? 'docs' : kind === 'completed' || kind === 'review_request' ? 'completed' : kind === 'under_review' || kind === 'submitted' || kind === 'status_update' ? 'review' : kind === 'renewal_reminder' || kind === 'receipt_rejected' ? 'reminder' : kind === 'quote_sent' || kind === 'government_fees' || kind === 'payment_received' ? 'invoice' : 'request'
  return {
    to, lang, subject: c.s,
    html: layout(env, lang, header,
      `${ui.h(c.t)}${ui.rows([[C.invoice.req, rtitle], ['#', ref8]])}${ui.p(c.b)}${ui.list(docs.map(label))}${c.btn ? ui.btn(c.btn, btnUrl) : ''}`),
    text: `${c.t}. ${c.b}`,
    template: { kind, params },
  }
}
