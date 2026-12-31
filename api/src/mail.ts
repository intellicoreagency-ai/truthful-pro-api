import type { Env } from './types'
import { COPY, RTL, fill, langOf, type Lang } from './mailtext'
import { buildJourneyParams, isJourneyKind, journeyTemplateId, JOURNEY_LABELS, type JourneyKind34 } from './emailJourney'
import { hmacHex, newId, openText, randomToken, sha256Hex, sealText } from './crypto'

// Customer email: a welcome email (with the confirmation link) first, then the invoice when the customer starts the transaction.
// Nothing is sent unless EMAIL_MODE is configured ('brevo'); tests use 'capture'. Invoices go only to a CONFIRMED address.
export type Mail = { to: string; subject: string; html: string; text: string; lang?: string; template?: { kind: MailKind; params: Record<string, string | boolean>; id?: number } }
export type MailKind = JourneyKind34 // the 34 journey steps (emailJourney.ts); Brevo ids 679-882 x 6 languages
type JourneyKind = 'request_received' | 'documents_needed' | 'under_review' | 'completed'
const LANGS = ['ar', 'en', 'ru', 'zh', 'fr', 'ur']
export const mailbox: Mail[] = [] // 'capture' mode only (never used in production)

export const emailMode = (env: Env): 'none' | 'brevo' | 'capture' =>
  env.EMAIL_MODE === 'brevo' && env.BREVO_API_KEY && env.EMAIL_FROM ? 'brevo' : env.EMAIL_MODE === 'capture' && env.ENVIRONMENT !== 'production' ? 'capture' : 'none'

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string))
export const validEmail = (e: unknown): e is string => typeof e === 'string' && e.length <= 120 && /^[^\s@<>"',;:()\[\]\\]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/.test(e)

/** Brevo template id for this journey step/language: EMAIL_TEMPLATES override, else the built-in
 *  679-882 map. EMAIL_JOURNEY_TEMPLATES=off forces built-in HTML (one-switch rollback). */
function templateId(env: Env, kind: MailKind, lang?: string): number {
  return journeyTemplateId(env.EMAIL_TEMPLATES, kind, lang, env.EMAIL_JOURNEY_TEMPLATES !== 'off')
}

async function transmit(env: Env, m: Mail): Promise<boolean> {
  const mode = emailMode(env)
  if (mode === 'capture') { mailbox.push(m); return true }
  if (mode !== 'brevo') return false
  try {
    const r = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST', headers: { 'api-key': env.BREVO_API_KEY as string, 'content-type': 'application/json', accept: 'application/json' },
      // If the owner edits the design in Brevo (a transactional template id is configured), use it with the data as parameters; otherwise send the built-in HTML.
      body: JSON.stringify((() => { const tid = m.template ? m.template.id ?? templateId(env, m.template.kind, m.lang) : NaN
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


/** Every confirmation link ever emailed for the CURRENT pending/current address stays valid
 *  until it expires or one of them is used (migration 0033): the 24h reminder (step 03) is
 *  composed in a fresh isolate that cannot know the raw token from step 01, so it mints a new
 *  link — that must not kill the link already sitting in the customer's inbox. Setting a new
 *  address clears the table for the user, so links for a superseded address still die.
 *  Best-effort: before 0033 is applied these no-op and the single column hash behaves as before. */
async function rememberConfirmToken(env: Env, userId: string, purpose: 'current' | 'pending', hash: string, expires: number): Promise<boolean> {
  try {
    await env.DB.prepare('INSERT OR IGNORE INTO email_confirm_tokens (hash,user_id,purpose,expires_at,created_at) VALUES (?,?,?,?,?)')
      .bind(hash, userId, purpose, expires, Date.now()).run()
    return true
  } catch { return false }
}
async function clearConfirmTokens(env: Env, userId: string): Promise<void> {
  try { await env.DB.prepare('DELETE FROM email_confirm_tokens WHERE user_id=?').bind(userId).run() } catch { /* pre-0033 */ }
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
    env.DB.prepare("DELETE FROM email_outbox WHERE user_id=? AND kind IN ('welcome','confirm_email','confirm_reminder')").bind(userId), // a fresh confirmation email must queue even if an earlier welcome was sent
    env.DB.prepare("INSERT OR IGNORE INTO email_outbox (id,user_id,kind,ref_id,created_at) VALUES (?,?,'welcome','',?)").bind(newId(), userId, now),
    // Step 01 (welcome) already carries the confirmation link, so step 02 is NOT queued here:
    // a new customer gets one email, not two back-to-back. Step 02 stays available to managers.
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
    await clearConfirmTokens(env, userId) // links for any superseded address die here
    await rememberConfirmToken(env, userId, 'current', await sha256Hex(token), now + 7 * 86400000)
    pendingToken.set(userId, token) // the raw token lives only until the welcome email is composed
    await flushUser(env, userId)
    return 'set'
  }
  await env.DB.batch([
    env.DB.prepare('UPDATE users SET pending_email_enc=?, pending_email_hash=?, pending_email_token_hash=?, pending_email_expires=? WHERE id=?')
      .bind(await sealText(env.DATA_KEY, `user-email:${userId}`, lower), emailHash, await sha256Hex(token), now + 7 * 86400000, userId),
    queueWelcome[0]!, // drop stale confirmation rows
    cur.email_verified_at // step 02 for a confirmed customer changing address; never confirmed yet: welcome again
      ? env.DB.prepare("INSERT OR IGNORE INTO email_outbox (id,user_id,kind,ref_id,created_at) VALUES (?,?,'confirm_email',?,?)").bind(newId(), userId, emailHash, now)
      : queueWelcome[1]!,
    queueWelcome[2]!, // step 03 reminder
  ])
  await clearConfirmTokens(env, userId)
  await rememberConfirmToken(env, userId, 'pending', await sha256Hex(token), now + 7 * 86400000)
  pendingToken.set(userId, token)
  await flushUser(env, userId) // confirmation link goes to the NEW address
  if (cur.email_verified_at) await notifyEmailChange(env, userId, cur, lower).catch(() => null) // and a warning to the verified OLD address
  return 'pending'
}

/** Security notice to the current (verified) address when an email change is requested. No link: the old address keeps working until the new one confirms. */
async function notifyEmailChange(env: Env, userId: string, cur: { email_enc: string | null; language: string; email_lang: string | null }, newEmail: string): Promise<void> {
  if (emailMode(env) === 'none' || !cur.email_enc) return
  const to = await openText(env.DATA_KEY, `user-email:${userId}`, cur.email_enc)
  const l = langOf(cur.email_lang ?? cur.language), ar = l === 'ar'
  const subject = ar ? 'طلب تغيير البريد الإلكتروني لحسابك' : 'Email change requested for your account'
  const body = ar
    ? `طُلب تغيير بريد حسابك في تروثفل إلى ${newEmail}. لن يتغيّر بريدك الحالي ولن يتوقف تسجيل الدخول به إلا بعد تأكيد العنوان الجديد من الرابط المرسل إليه. إن لم تطلب هذا التغيير، غيّر كلمة المرور فوراً وتواصل معنا على support@truthfulclearance.com.`
    : `A change of your Truthful account email to ${newEmail} was requested. Your current address stays active for sign-in until the new address is confirmed from the link sent to it. If you did not request this, change your password immediately and contact support@truthfulclearance.com.`
  await transmit(env, { to, lang: l, subject, html: layout(env, l, 'dubai', `${ui.h(subject)}${ui.p(body)}`), text: body, template: { kind: 'email_change_alert', params: buildJourneyParams(env, 'email_change_alert', { new_email: newEmail }).params } })
}
const pendingToken = new Map<string, string>()

/** One-time code email (password reset), in the customer's language. Returns false when email is not configured or the send failed. */
export async function sendCodeEmail(env: Env, to: string, lang: string, code: string, kind: 'password_reset' | 'verification_code' = 'password_reset'): Promise<boolean> {
  const l = langOf(lang), c = COPY[l].code
  return transmit(env, {
    to, lang: l, subject: fill(c.s, { code }),
    html: layout(env, l, 'dubai', `${ui.h(c.t)}${ui.p(c.b)}${ui.code(code)}`),
    text: `${c.t}: ${code}`,
    template: { kind, params: buildJourneyParams(env, kind, { code }).params },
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

/** Confirms the address from any unexpired link we emailed for it (welcome step 01, a manager
 *  step 02, or the step 03 reminder — all stay valid until one is used, then all die), then
 *  sends anything that was waiting. Legacy single-column hashes still confirm. */
export async function confirmEmail(env: Env, token: string): Promise<boolean> {
  const h = await sha256Hex(token), now = Date.now()
  let known: { user_id: string; purpose: 'current' | 'pending' } | null = null
  try {
    known = await env.DB.prepare('SELECT user_id,purpose FROM email_confirm_tokens WHERE hash=? AND expires_at>?').bind(h, now)
      .first<{ user_id: string; purpose: 'current' | 'pending' }>()
  } catch { /* pre-0033: column hashes only */ }
  // A pending change confirms first: only now does the new address replace the old login/reset address.
  const p = known?.purpose === 'pending'
    ? await env.DB.prepare('SELECT id,pending_email_enc,pending_email_hash FROM users WHERE id=? AND pending_email_enc IS NOT NULL AND deleted_at IS NULL').bind(known.user_id)
        .first<{ id: string; pending_email_enc: string; pending_email_hash: string }>()
    : !known ? await env.DB.prepare('SELECT id,pending_email_enc,pending_email_hash FROM users WHERE pending_email_token_hash=? AND pending_email_expires>? AND deleted_at IS NULL').bind(h, now)
        .first<{ id: string; pending_email_enc: string; pending_email_hash: string }>() : null
  if (p) {
    const taken = await env.DB.prepare('SELECT id FROM users WHERE email_hash=? AND id!=? AND deleted_at IS NULL').bind(p.pending_email_hash, p.id).first()
    if (taken) { await env.DB.prepare('UPDATE users SET pending_email_enc=NULL, pending_email_hash=NULL, pending_email_token_hash=NULL, pending_email_expires=NULL WHERE id=?').bind(p.id).run(); await clearConfirmTokens(env, p.id); return false }
    const r = await env.DB.prepare('UPDATE users SET email_enc=?, email_hash=?, email_verified_at=?, email_token_hash=NULL, pending_email_enc=NULL, pending_email_hash=NULL, pending_email_token_hash=NULL, pending_email_expires=NULL WHERE id=? AND pending_email_hash=?')
      .bind(p.pending_email_enc, p.pending_email_hash, now, p.id, p.pending_email_hash).run()
    if (!r.meta.changes) return false
    await clearConfirmTokens(env, p.id) // one use kills every other link for this address
    pendingToken.delete(p.id)
    await flushUser(env, p.id).catch(() => null)
    await sendConfirmedMail(env, p.id).catch(() => null)
    return true
  }
  if (known?.purpose === 'pending') return false
  const u = known
    ? await env.DB.prepare('SELECT id FROM users WHERE id=? AND email_verified_at IS NULL AND deleted_at IS NULL').bind(known.user_id).first<{ id: string }>()
    : await env.DB.prepare('SELECT id FROM users WHERE email_token_hash=? AND email_token_expires>? AND deleted_at IS NULL').bind(h, now).first<{ id: string }>()
  if (!u) return false
  const r = await env.DB.prepare('UPDATE users SET email_verified_at=?, email_token_hash=NULL WHERE id=? AND email_verified_at IS NULL').bind(now, u.id).run()
  if (!r.meta.changes) return false
  await clearConfirmTokens(env, u.id)
  pendingToken.delete(u.id)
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
    template: { kind: 'confirmed', params: buildJourneyParams(env, 'confirmed').params },
  })
  await enqueueJourney34(env, { userId, kind: 'how_to_use', refId: 'account' }).catch(() => null) // step 05, once
  await enqueueJourney34(env, { userId, kind: 'book_appointment', refId: 'account', dueAt: Date.now() + 3 * 86400000 }).catch(() => null) // step 32, once
}

type Row = { id: string; kind: string; ref_id: string; attempts: number; params_json: string | null }
/** Sends this customer's queued emails in order: welcome first, then invoices (only to a confirmed address). Failures stay queued for the retry job. */
export async function flushUser(env: Env, userId: string): Promise<void> {
  if (emailMode(env) === 'none') return
  // A database lease coordinates inline flushes and scheduled retries across Worker isolates.
  const token = newId(), now = Date.now()
  const claim = await env.DB.prepare('INSERT INTO email_flush_leases (user_id,token,expires_at) VALUES (?,?,?) ON CONFLICT(user_id) DO UPDATE SET token=excluded.token,expires_at=excluded.expires_at WHERE email_flush_leases.expires_at<=?').bind(userId, token, now + 120000, now).run()
  if (!claim.meta.changes) return
  try {
    const u = await env.DB.prepare('SELECT email_enc,pending_email_enc,email_verified_at,language,email_lang FROM users WHERE id=? AND deleted_at IS NULL').bind(userId).first<{ email_enc: string | null; pending_email_enc: string | null; email_verified_at: number | null; language: string; email_lang: string | null }>()
    if (!u?.email_enc && !u?.pending_email_enc) return
    const to = u.email_enc ? await openText(env.DATA_KEY, `user-email:${userId}`, u.email_enc) : ''
    // The welcome/confirmation email goes to the pending address when a change is awaiting confirmation; everything else to the current address.
    const welcomeTo = u.pending_email_enc ? await openText(env.DATA_KEY, `user-email:${userId}`, u.pending_email_enc) : to
    const rows = (await env.DB.prepare("SELECT id,kind,ref_id,attempts,params_json FROM email_outbox WHERE user_id=? AND status='pending' AND attempts<6 AND due_at<=? ORDER BY CASE kind WHEN 'welcome' THEN 0 ELSE 1 END, created_at").bind(userId, Date.now()).all<Row>()).results
    for (const row of rows) {
      const renewed = await env.DB.prepare('UPDATE email_flush_leases SET expires_at=? WHERE user_id=? AND token=? AND expires_at>?').bind(Date.now() + 120000, userId, token, Date.now()).run()
      if (!renewed.meta.changes) return
      const preConfirm = row.kind === 'welcome' || row.kind === 'confirm_email' || row.kind === 'confirm_reminder'
      if (!preConfirm && !u.email_verified_at) continue // wait until the address is confirmed
      const lang = langOf(u.email_lang ?? u.language)
      // step 32 is pointless once the customer has sent a request
      if (row.kind === 'book_appointment' && row.ref_id === 'account' && await env.DB.prepare("SELECT 1 x FROM requests WHERE user_id=? AND status!='draft' AND deleted_at IS NULL").bind(userId).first()) {
        await env.DB.prepare("UPDATE email_outbox SET status='skipped' WHERE id=?").bind(row.id).run(); continue
      }
      const mail = preConfirm
        ? ((row.kind === 'confirm_reminder' && u.email_verified_at) || (row.kind === 'confirm_email' && !row.ref_id) ? null : await welcomeMail(env, userId, welcomeTo, lang, row.kind as MailKind))
        : row.kind === 'invoice' ? await invoiceMail(env, userId, row.ref_id, to, lang)
        : row.kind === 'payment_reminder' ? await invoiceMail(env, userId, row.ref_id, to, lang, true)
        : isJourneyKind(row.kind) ? await journeyMail(env, row.kind, row.ref_id, to, lang, row.params_json)
        : null
      if (mail) mail.lang = lang
      if (!mail) { await env.DB.prepare("UPDATE email_outbox SET status='skipped' WHERE id=?").bind(row.id).run(); continue }
      const ok = await transmit(env, mail)
      await env.DB.prepare(ok ? "UPDATE email_outbox SET status='sent', sent_at=?, attempts=attempts+1 WHERE id=?" : "UPDATE email_outbox SET attempts=attempts+1, last_error='send_failed' WHERE id=?").bind(...(ok ? [Date.now(), row.id] : [row.id])).run()
      if (!ok) break // keep the order: do not send the invoice before the welcome email
    }
  } finally {
    await env.DB.prepare('DELETE FROM email_flush_leases WHERE user_id=? AND token=?').bind(userId, token).run()
  }
}

/** Retry job (cron): everything still pending. */
export async function flushAll(env: Env): Promise<void> {
  const users = await env.DB.prepare("SELECT o.user_id FROM email_outbox o JOIN users u ON u.id=o.user_id WHERE o.status='pending' AND o.attempts<6 AND o.due_at<=? AND u.deleted_at IS NULL AND (u.email_verified_at IS NOT NULL OR o.kind IN ('welcome','confirm_email','confirm_reminder')) GROUP BY o.user_id ORDER BY MIN(o.due_at), MIN(o.created_at) LIMIT 50").bind(Date.now()).all<{ user_id: string }>()
  for (const u of users.results) await flushUser(env, u.user_id).catch(() => console.error('email_flush_failed'))
}


async function welcomeMail(env: Env, userId: string, to: string, lang: Lang, kind: MailKind = 'welcome'): Promise<Mail | null> {
  let token = pendingToken.get(userId)
  if (!token) { // reminder/retry in a fresh isolate: mint another link WITHOUT invalidating earlier ones
    token = randomToken(32)
    const pend = await env.DB.prepare('SELECT pending_email_enc FROM users WHERE id=?').bind(userId).first<{ pending_email_enc: string | null }>()
    const remembered = await rememberConfirmToken(env, userId, pend?.pending_email_enc ? 'pending' : 'current', await sha256Hex(token), Date.now() + 7 * 86400000)
    if (!remembered) { // pre-0033 fallback only: single column hash, as before
      if (pend?.pending_email_enc) await env.DB.prepare('UPDATE users SET pending_email_token_hash=?, pending_email_expires=? WHERE id=?').bind(await sha256Hex(token), Date.now() + 7 * 86400000, userId).run()
      else await env.DB.prepare('UPDATE users SET email_token_hash=?, email_token_expires=? WHERE id=? AND email_verified_at IS NULL').bind(await sha256Hex(token), Date.now() + 7 * 86400000, userId).run()
    }
    pendingToken.set(userId, token)
  }
  const base = (env.PUBLIC_BASE_URL ?? '').replace(/\/$/, '')
  const link = `${base}/v1/email/confirm?token=${encodeURIComponent(token)}`
  // keep the raw token for steps 01-03 in this process; setCustomerEmail overwrites it on a new address
  const c = COPY[lang].welcome
  return {
    to, lang, subject: c.s,
    html: layout(env, lang, 'welcome', `${ui.h(c.t)}${ui.p(c.b)}${ui.btn(c.btn, link)}`),
    text: `${c.t} ${c.b} ${link}`,
    template: { kind, params: buildJourneyParams(env, kind, { confirm_url: link }).params },
  }
}

async function invoiceMail(env: Env, userId: string, docId: string, to: string, lang: Lang, reminder = false): Promise<Mail | null> {
  const d = await env.DB.prepare("SELECT number,total_fils,snapshot,status,request_id,is_test FROM fin_documents WHERE id=? AND doc_type='invoice'").bind(docId).first<{ number: string; total_fils: number; snapshot: string; status: string; request_id: string; is_test: number }>()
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
  const plain = (d.total_fils / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  const params = { ...buildJourneyParams(env, reminder ? 'payment_reminder' : 'invoice', { reference: d.number, amount: plain, transaction_name: rtitle, invoice_id: docId, request_id: d.request_id }).params, invoice_number: d.number, invoice_ref: d.number, request_title_ar: String(title.ar ?? ''), request_title_en: String(title.en ?? ''), payment_note: env.COMPANY_PAYMENT_NOTE ?? '', is_test: !!d.is_test }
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

const STABLE_REF: JourneyKind34[] = ['request_received', 'documents_received', 'completed', 'review_request', 'thank_you', 'how_to_use']
/** Progress notes the customer may switch off (users.status_emails). Everything else is always sent. */
const OPTIONAL_KINDS: JourneyKind34[] = ['how_to_use', 'request_received', 'documents_received', 'under_review', 'submitted', 'status_update', 'review_request', 'next_steps', 'draft_saved', 'book_appointment', 'followup_completed', 'thank_you']
async function optedOut(env: Env, userId: string, kind: JourneyKind34): Promise<boolean> {
  if (!OPTIONAL_KINDS.includes(kind)) return false
  return (await env.DB.prepare('SELECT status_emails FROM users WHERE id=?').bind(userId).first<{ status_emails: number }>())?.status_emails === 0
}

/** Queues one journey step for a request (best effort; never blocks the status/money action).
 *  Dedupe is the outbox unique index on (user, kind, ref): stable kinds once per request,
 *  repeatable kinds once per event ref. Sent to a confirmed address only (steps 01-03 excepted). */
export async function enqueueJourneyEmail(env: Env, requestId: string, kind: JourneyKind34, ref?: string, dueAt = 0, params?: Record<string, string | boolean>): Promise<void> {
  const r = await env.DB.prepare('SELECT user_id FROM requests WHERE id=? AND deleted_at IS NULL').bind(requestId).first<{ user_id: string }>()
  if (!r || await optedOut(env, r.user_id, kind)) return
  const refId = ref ?? (STABLE_REF.includes(kind) ? requestId : `${requestId}:${Date.now()}`)
  await env.DB.prepare('INSERT OR IGNORE INTO email_outbox (id,user_id,kind,ref_id,created_at,due_at,params_json) VALUES (?,?,?,?,?,?,?)')
    .bind(newId(), r.user_id, kind, refId, Date.now(), dueAt, params ? JSON.stringify({ request_id: requestId, ...params }) : JSON.stringify({ request_id: requestId })).run()
  await flushUser(env, r.user_id).catch(() => null)
}

/** Government-fee receipt steps 35/36. Call 35 only after the customer's receipt/report is stored,
 *  and 36 only after staff verify it; neither step pays anything automatically. Amount is plain
 *  (the Brevo templates append the currency), and stage_name is localised when the mail is built. */
export async function enqueueGovReceiptEmail(env: Env, p: {
  requestId: string; kind: 'gov_receipt_verifying' | 'gov_receipt_verified'; source: 'authority' | 'stage';
  paymentId: string; amountFils: number; stageNameAr?: string; stageNameEn?: string; eventKey?: string
}): Promise<void> {
  const amount = (p.amountFils / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  await enqueueJourneyEmail(env, p.requestId, p.kind,
    `${p.requestId}:gov-receipt:${p.source}:${p.paymentId}:${p.kind}:${p.eventKey ?? 'once'}`, 0,
    { amount, stage_name_ar: p.stageNameAr ?? 'رسوم حكومية', stage_name_en: p.stageNameEn ?? 'Government fees' })
}

/** Queues any journey step for a customer directly (appointments, inquiries, consultations,
 *  drafts, book/follow-up/thank-you — steps whose event lives outside a request, or a manager
 *  sending from the dashboard). Event-only params (code, gov_payment_url, ...) must be supplied. */
export async function enqueueJourney34(env: Env, p: { userId: string; kind: JourneyKind34; refId?: string; params?: Record<string, string | boolean>; dueAt?: number }): Promise<void> {
  const { missing } = buildJourneyParams(env, p.kind, p.params ?? {})
  if (missing.length) throw new Error(`missing_params:${missing.join(',')}`)
  if (await optedOut(env, p.userId, p.kind)) return
  await env.DB.prepare('INSERT OR IGNORE INTO email_outbox (id,user_id,kind,ref_id,created_at,due_at,params_json) VALUES (?,?,?,?,?,?,?)')
    .bind(newId(), p.userId, p.kind, p.refId ?? `${p.kind}:${Date.now()}`, Date.now(), p.dueAt ?? 0, JSON.stringify(p.params ?? {})).run()
  await flushUser(env, p.userId).catch(() => null)
}

/** Booked appointment or consultation (Dubai time). Queues the confirmation now; an appointment also
 *  gets step 29 an hour later and 25 a day before. A newer booking replaces the pending follow-ups. */
export async function enqueueBooking(env: Env, userId: string, kind: 'appointment_booked' | 'appointment_reminder' | 'consultation_confirmed', at: number, params: Record<string, string | boolean>, key: string): Promise<void> {
  const u = await env.DB.prepare('SELECT email_lang FROM users WHERE id=?').bind(userId).first<{ email_lang: string | null }>()
  const loc = `${u?.email_lang ?? 'ar'}-u-nu-latn`
  const part = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(loc, { timeZone: 'Asia/Dubai', ...o }).format(at)
  const all = { ...params, appointment_day: part({ day: 'numeric' }), appointment_month: part({ month: 'long' }), time: part({ hour: '2-digit', minute: '2-digit' }) }
  await enqueueJourney34(env, { userId, kind, refId: `${kind}:${at}:${key}`, params: all })
  if (kind !== 'appointment_booked') return
  const refId = `appt:${at}:${key}`
  await env.DB.prepare("UPDATE email_outbox SET status='skipped' WHERE user_id=? AND status='pending' AND ref_id LIKE 'appt:%' AND ref_id!=?").bind(userId, refId).run() // rescheduled
  await enqueueJourney34(env, { userId, kind: 'prepare_documents', refId, params: all, dueAt: Date.now() + 3600000 })
  if (at - 86400000 > Date.now()) await enqueueJourney34(env, { userId, kind: 'appointment_reminder', refId, params: all, dueAt: at - 86400000 })
}

/** Amount + official government payment link for a request, when the step needs them.
 *  Defensive reads: a missing table/column must never break the email queue. */
async function journeyMoney(env: Env, kind: JourneyKind34, requestId: string): Promise<{ amount?: string; gov_payment_url?: string }> {
  const aed = (fils: unknown) => typeof fils === 'number' && fils >= 0 ? (fils / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : undefined
  try {
    if (kind === 'government_fees') {
      const g = await env.DB.prepare('SELECT amount_fils,pay_url FROM gov_payments WHERE request_id=? ORDER BY created_at DESC LIMIT 1').bind(requestId).first<{ amount_fils: number; pay_url: string }>().catch(() => null)
      if (g?.pay_url) return { amount: aed(g.amount_fils), gov_payment_url: g.pay_url }
      const q = await env.DB.prepare('SELECT gov_fils,gov_pay_url FROM quotes WHERE request_id=? AND gov_pay_url IS NOT NULL ORDER BY rowid DESC LIMIT 1').bind(requestId).first<{ gov_fils: number; gov_pay_url: string }>().catch(() => null)
      if (q?.gov_pay_url) return { amount: aed(q.gov_fils), gov_payment_url: q.gov_pay_url }
      return {}
    }
    if (kind === 'gov_receipt_verifying' || kind === 'gov_receipt_verified') {
      const plain = (fils: unknown) => typeof fils === 'number' && fils >= 0 ? (fils / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : undefined
      const g = await env.DB.prepare("SELECT amount_fils FROM gov_payments WHERE request_id=? AND status IN ('reported','verified') ORDER BY COALESCE(reported_at,created_at) DESC LIMIT 1").bind(requestId).first<{ amount_fils: number }>().catch(() => null)
      if (g) return { amount: plain(g.amount_fils) }
      const a = await env.DB.prepare("SELECT amount_fils FROM authority_payments WHERE request_id=? AND status IN ('reported','verified') ORDER BY created_at DESC LIMIT 1").bind(requestId).first<{ amount_fils: number }>().catch(() => null)
      return { amount: plain(a?.amount_fils) }
    }
    if (kind === 'quote_sent' || kind === 'request_received' || kind === 'renewal_reminder') {
      const q = await env.DB.prepare('SELECT total_fils FROM quotes WHERE request_id=? ORDER BY rowid DESC LIMIT 1').bind(requestId).first<{ total_fils: number }>().catch(() => null)
      return { amount: aed(q?.total_fils) }
    }
  } catch { /* fall through with no money params */ }
  return {}
}

/** Company quotes use the owner's company design (Brevo 938), which itemises government fees and our fee. */
const COMPANY_QUOTE_TEMPLATE = 938
const COMPANY_SERVICES = new Set(['immigration-visas', 'company-formation', 'trade-licenses', 'mohre-company-registration', 'labor-employment', 'wage-protection', 'commercial-ejari',
  'notary-companies', 'courts-legal-companies', 'legal-translation-companies', 'rta-companies', 'corporate-tax', 'bank-account', 'customs'])

async function companyQuote(env: Env, requestId: string): Promise<Record<string, string> | null> {
  const q = await env.DB.prepare("SELECT q.total_fils,q.gov_fils,r.service_id FROM quotes q JOIN requests r ON r.id=q.request_id WHERE q.request_id=? AND q.status IN ('issued','accepted') ORDER BY q.rowid DESC LIMIT 1").bind(requestId).first<{ total_fils: number; gov_fils: number; service_id: string }>()
  if (!q || !COMPANY_SERVICES.has(q.service_id)) return null
  const aed = (fils: number) => `${(fils / 100).toLocaleString('en-US', { maximumFractionDigits: 2 })} درهم`
  return {
    our_fee: aed(q.total_fils), gov_fees: q.gov_fils > 0 ? aed(q.gov_fils) : 'لا توجد رسوم حكومية في هذا العرض', total: aed(q.total_fils + q.gov_fils),
    cta: 'راجعوا العرض ووافقوا عليه', cta_heading: 'العرض بانتظار موافقتكم في حسابكم',
  }
}

/** Built-in HTML in the customer's language; the Brevo templates are fed with the same params.
 *  Steps with dedicated copy keep it; every other step composes from its label + params, so a
 *  queued step can never arrive empty. A step whose event-only param is missing is skipped. */
async function journeyMail(env: Env, kind: JourneyKind34, ref: string, to: string, lang: Lang, paramsJson?: string | null): Promise<Mail | null> {
  let given: Record<string, string | boolean> = {}
  try { given = JSON.parse(paramsJson ?? '{}') as Record<string, string | boolean> } catch { /* ignore */ }
  const requestId = String(given.request_id ?? ref.split(':')[0])
  const r = await env.DB.prepare("SELECT data,status FROM requests WHERE id=? AND deleted_at IS NULL").bind(requestId).first<{ data: string; status: string }>().catch(() => null)
  if (kind === 'documents_needed' && r && r.status !== 'needs_documents') return null // already answered: nothing to ask
  if (kind === 'review_request' && r && r.status !== 'completed') return null // reopened since completion
  if (kind === 'draft_saved' && r && r.status !== 'draft') return null // submitted since: no longer a draft
  if ((kind === 'followup_completed' || kind === 'thank_you') && r && r.status !== 'completed') return null
  if (kind === 'next_steps' && ref === requestId && r && r.status !== 'submitted' && r.status !== 'review') return null // moved on within the day
  let d: any = {}; try { d = JSON.parse(r?.data ?? '{}') } catch { /* */ }
  const title = d.title ?? {}
  const docs = kind === 'documents_needed'
    ? (await env.DB.prepare('SELECT label_ar,label_en,note_ar,note_en FROM missing_documents WHERE request_id=? AND resolved_at IS NULL ORDER BY created_at').bind(requestId).all<{ label_ar: string; label_en: string; note_ar: string; note_en: string }>()).results
    : []
  const C = COPY[lang], ar = RTL.has(lang)
  const ref8 = requestId.slice(0, 8).toUpperCase()
  const rtitle = String((ar ? title.ar : title.en) ?? title.en ?? title.ar ?? '')
  const money = await journeyMoney(env, kind, requestId)
  const { params, missing } = buildJourneyParams(env, kind, { ...(r ? { reference: ref8, request_ref: ref8, transaction_name: rtitle } : {}), documents: docs.map((x) => (ar ? x.label_ar : x.label_en)).join(ar ? '، ' : ', '),
    request_title_ar: String(title.ar ?? ''), request_title_en: String(title.en ?? ''),
    stage_name: String((ar ? given.stage_name_ar : given.stage_name_en) ?? given.stage_name ?? rtitle), ...money,
    ...(r ? {} : { appointment_id: given.reference, inquiry_id: given.reference, consultation_id: given.reference }), // no linked request: links carry the reference
    ...given, request_id: r ? requestId : undefined,
  })
  if (missing.length) return null // e.g. government_fees without the official link: never send a broken button
  const company = kind === 'quote_sent' && r && Number.isInteger(templateId(env, kind, lang))
    ? await companyQuote(env, requestId) : null
  const dedicated: Partial<Record<JourneyKind34, { s: string; t: string; b: string; btn?: string }>> = {
    request_received: C.received, documents_needed: C.docs, under_review: C.review, completed: C.done,
  }
  const c = dedicated[kind]
  if (c) {
    const label = (x: { label_ar: string; label_en: string; note_ar: string; note_en: string }) => { const n = ar ? x.note_ar : x.note_en; return `${ar ? x.label_ar : x.label_en}${n ? ` — ${n}` : ''}` }
    return {
      to, lang, subject: c.s,
      html: layout(env, lang, kind === 'documents_needed' ? 'docs' : kind === 'completed' ? 'completed' : kind === 'under_review' ? 'review' : 'request',
        `${ui.h(c.t)}${ui.rows([[C.invoice.req, rtitle], ['#', ref8]])}${ui.p(c.b)}${ui.list(docs.map(label))}${c.btn ? ui.btn(c.btn, String(params.request_url ?? APP)) : ''}`),
      text: `${c.t}. ${c.b}`,
      template: { kind, params },
    }
  }
  const [labelAr, labelEn] = JOURNEY_LABELS[kind]
  const heading = ar ? labelAr : labelEn
  const url = Object.entries(params).find(([k, v]) => k.endsWith('_url') && typeof v === 'string')?.[1] as string | undefined
  const say = (k: string) => typeof params[k] === 'string' ? String(params[k]) : ''
  const facts: [string, string][] = rtitle ? [[C.invoice.req, rtitle], ['#', ref8]] : []
  if (kind === 'receipt_rejected' && say('reason')) facts.push([ar ? 'السبب' : 'Reason', say('reason')])
  if ((kind === 'appointment_booked' || kind === 'appointment_reminder' || kind === 'consultation_confirmed') && say('time')) facts.push([ar ? 'الموعد' : 'Date and time', `${say('appointment_day')} ${say('appointment_month')}، ${say('time')}`.replace('،', ar ? '،' : ',')])
  if ((kind === 'inquiry_received' || kind === 'inquiry_reply') && say('question')) facts.push([ar ? 'سؤالك' : 'Your question', say('question')])
  const reply = kind === 'inquiry_reply' ? say('reply') : ''
  return {
    to, lang, subject: heading,
    html: layout(env, lang, 'dubai', `${ui.h(heading)}${facts.length ? ui.rows(facts) : ''}${reply ? ui.p(reply, 'white-space:pre-line') : ''}${url ? ui.btn(ar ? 'افتح التطبيق' : 'Open the app', url) : ''}`),
    text: [heading, ...facts.map(([k, v]) => `${k}: ${v}`), reply].filter(Boolean).join('\n'),
    template: company ? { kind, id: COMPANY_QUOTE_TEMPLATE, params: { ...params, transaction: rtitle, ...company } } : { kind, params },
  }
}
