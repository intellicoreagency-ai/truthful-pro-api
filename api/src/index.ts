import { Hono } from 'hono'
import type { Env, Vars } from './types'
import { b64, hashPassword, hmacHex, hmacHexText, strongPassword, verifyPassword, waCode, newId, open, openText, otpCode, randomToken, seal, sealText, sha256Hex, timingSafeEqual } from './crypto'
import { cleanAttribution, cleanText, sanitizeData, MAX_FILES_PER_REQUEST, MAX_FILE_BYTES, REQUEST_STATUSES, applicantValid, isServiceId, isUuid, normalizePhone, decodeHeader, safeFileName, sniffFile } from './validate'
import { allow, audit, clientIp, jsonBody, readBodyCapped, requireAuth, securityHeaders, type C } from './security'
import { staff } from './staff'
import { webSession, WEB_SESSION_HEADER } from './webSession'
import { mountClientPasskeys } from './clientPasskeys'
import { scanBytes, scannerMode, uploadsBlocked, wakeScanner } from './scanner'
import { SLOT_TYPES, TYPE_LABEL, decide, slotAllowed, slotFromLabel, slotLabel, requiredFileSlots, documentExpiry } from './docMatch'
import { inspectMode, readDocumentText } from './inspect'
import { completeMissing, fireReminders, recordTransition, workFor } from './ops'
import { isProvider, makeLinkToken, readLinkToken, socialConfigured, verifyIdToken } from './social'
import { emailMode, confirmEmail, enqueueGovReceiptEmail, enqueueInvoiceEmail, enqueueJourneyEmail, flushAll, sendCodeEmail, setCustomerEmail, validEmail , enqueueBooking } from './mail'
import { queueWhatsAppReply, whatsappMediaReply, whatsappRepliesEnabled, whatsappReturnPage, whatsappReturnUrl } from './whatsapp'
import { acceptQuote, creditFor, declineQuote, fixedFee, govFor, insertAuthorityPayment, insertPayment, invoiceFixedFee, isFils, listQuoteVersions, renderDocument, taxSnap, totalsFor, type DocRow } from './finance'

const ACCESS_TTL = 15 * 60 * 1000
const REFRESH_TTL = 30 * 24 * 3600 * 1000
const MAX_OTP_ATTEMPTS = 5

export const app = new Hono<{ Bindings: Env; Variables: Vars }>()
app.use('*', securityHeaders)
// Optional CORS for the web build only. Empty by default: native apps do not need it.
// Headers are added AFTER the handler runs so they also reach handlers that return a ready-made Response (documents, files).
app.use('*', async (c, next) => {
  const origin = c.req.header('origin')
  const allowed = (c.env.ALLOWED_ORIGINS ?? '').split(',').map((x) => x.trim()).filter(Boolean)
  const ok = !!origin && allowed.includes(origin)
  if (c.req.method === 'OPTIONS') {
    c.header('Vary', 'Origin')
    if (!ok) return c.body(null, 403)
    c.header('Access-Control-Allow-Origin', origin as string)
    c.header('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE'); c.header('Access-Control-Allow-Headers', 'authorization,content-type,x-file-name,x-client-key,x-doc-slot,idempotency-key'); c.header('Access-Control-Max-Age', '600')
    return c.body(null, 204)
  }
  await next()
  c.res.headers.append('Vary', 'Origin')
  if (ok) c.res.headers.set('Access-Control-Allow-Origin', origin as string)
})
app.onError((e, c) => {
  const requestId = crypto.randomUUID()
  // Never log raw exception messages, URLs, bodies, tokens or customer data.
  console.error('unhandled', { requestId, method: c.req.method, errorType: e instanceof Error ? 'Error' : 'unknown' })
  c.header('X-Request-Id', requestId)
  return c.json({ error: 'server_error' }, 500)
})
app.notFound((c) => c.json({ error: 'not_found' }, 404))

// The link in the welcome email. GET only changes the confirmation flag of the address the link was issued for.
app.get('/v1/email/confirm', async (c) => {
  const ok = await confirmEmail(c.env, c.req.query('token') ?? '')
  return c.html(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="font-family:Arial;text-align:center;margin:15vh 16px"><h2>${ok ? 'تم تأكيد بريدك الإلكتروني ✓<br>Email confirmed ✓' : 'الرابط غير صالح أو منتهي<br>Link invalid or expired'}</h2></body>`, ok ? 200 : 400)
})
// readiness: live launch is refused while no real malware scanner is integrated
app.get('/health', (c) => c.json({ ok: true, scanner: scannerMode(c.env), ready: !uploadsBlocked(c.env), inspect: inspectMode(c.env), email: emailMode(c.env) !== 'none', whatsappReplies: whatsappRepliesEnabled(c.env) }))
// Public return page linked from the WhatsApp reply; carries no code/session.
app.get('/v1/whatsapp/return', whatsappReturnPage)

// ---------- Auth ----------
/** Phone OTP delivery is disabled: no Twilio SMS and no WhatsApp authentication template. The only phone
 *  verification is client-initiated WhatsApp (/v1/auth/wa/*: the customer messages us). These endpoints stay
 *  only as a local test harness (DEV_OTP_ECHO outside production/staging, code echoed, nothing sent). */
const otpHarnessOnly = (env: Env) => env.ENVIRONMENT !== 'production' && env.ENVIRONMENT !== 'staging' && env.DEV_OTP_ECHO === '1'
app.post('/v1/auth/otp/request', async (c) => {
  if (!otpHarnessOnly(c.env)) return c.json({ error: 'otp_disabled', method: 'whatsapp' }, 410)
  const body = await jsonBody(c)
  const phone = normalizePhone(body?.phone)
  if (!phone) return c.json({ error: 'invalid_phone' }, 400)
  const phoneHash = await hmacHex(c.env.PEPPER, `phone:${phone}`)
  if (!(await allow(c.env, `otp:p:${phoneHash}`, 3, 600)) || !(await allow(c.env, `otp:i:${clientIp(c)}`, 10, 600))) {
    return c.json({ error: 'too_many_requests' }, 429)
  }
  const code = otpCode()
  const id = newId()
  const ttl = Number(c.env.OTP_TTL_SECONDS ?? '300') * 1000
  await c.env.DB.prepare('INSERT INTO otp_challenges (id,phone_hash,code_hash,expires_at,created_at) VALUES (?,?,?,?,?)')
    .bind(id, phoneHash, await hmacHex(c.env.PEPPER, `otp:${id}:${code}`), Date.now() + ttl, Date.now()).run()
  await audit(c, 'otp.request', null)
  return c.json({ challengeId: id, expiresIn: ttl / 1000, devCode: code })
})

async function issueSession(c: C, userId: string) {
  const access = randomToken(32), refresh = randomToken(32), now = Date.now()
  await c.env.DB.prepare('INSERT INTO sessions (id,user_id,access_hash,refresh_hash,access_expires_at,refresh_expires_at,created_at) VALUES (?,?,?,?,?,?,?)')
    .bind(newId(), userId, await sha256Hex(access), await sha256Hex(refresh), now + ACCESS_TTL, now + REFRESH_TTL, now).run()
  return { accessToken: access, refreshToken: refresh, expiresIn: ACCESS_TTL / 1000 }
}

app.post('/v1/auth/otp/verify', async (c) => {
  if (!otpHarnessOnly(c.env)) return c.json({ error: 'otp_disabled', method: 'whatsapp' }, 410)
  const body = await jsonBody(c)
  const phone = normalizePhone(body?.phone)
  const challengeId = typeof body?.challengeId === 'string' ? body.challengeId : ''
  const code = typeof body?.code === 'string' ? body.code : ''
  if (!phone || !isUuid(challengeId) || !/^\d{6}$/.test(code)) return c.json({ error: 'invalid_request' }, 400)
  const phoneHash = await hmacHex(c.env.PEPPER, `phone:${phone}`)
  if (!(await allow(c.env, `verify:i:${clientIp(c)}`, 30, 600))) return c.json({ error: 'too_many_requests' }, 429)
  const ch = await c.env.DB.prepare('SELECT * FROM otp_challenges WHERE id=? AND phone_hash=? AND purpose=\'customer\'').bind(challengeId, phoneHash)
    .first<{ code_hash: string; attempts: number; expires_at: number; consumed_at: number | null }>()
  if (!ch || ch.consumed_at || ch.expires_at < Date.now() || ch.attempts >= MAX_OTP_ATTEMPTS) return c.json({ error: 'invalid_code' }, 401)
  // Count the attempt first so parallel guesses cannot exceed the cap.
  const upd = await c.env.DB.prepare('UPDATE otp_challenges SET attempts=attempts+1 WHERE id=? AND attempts<?').bind(challengeId, MAX_OTP_ATTEMPTS).run()
  if (!upd.meta.changes) return c.json({ error: 'invalid_code' }, 401)
  const expected = await hmacHex(c.env.PEPPER, `otp:${challengeId}:${code}`)
  if (!timingSafeEqual(expected, ch.code_hash)) { await audit(c, 'otp.fail', null); return c.json({ error: 'invalid_code' }, 401) }
  const used = await c.env.DB.prepare('UPDATE otp_challenges SET consumed_at=? WHERE id=? AND consumed_at IS NULL').bind(Date.now(), challengeId).run()
  if (!used.meta.changes) return c.json({ error: 'invalid_code' }, 401)

  const out = await loginPhone(c, phone, phoneHash)
  return c.json(out)
})

/** Finds or creates the user for a verified phone and opens a session. */
async function loginPhone(c: C, phone: string, phoneHash: string) {
  let user = await c.env.DB.prepare('SELECT id FROM users WHERE phone_hash=? AND deleted_at IS NULL').bind(phoneHash).first<{ id: string }>()
  let isNew = false
  if (!user) {
    // Atomic create-or-reuse: two verified challenges for the same number (double tap / retry /
    // register + sign-in racing) must land on ONE account. phone_hash is UNIQUE, so a plain
    // INSERT would make the loser fail with a constraint error after its challenge was consumed;
    // ON CONFLICT DO NOTHING + re-read makes the loser sign in to the winner's account instead.
    const id = newId()
    const ins = await c.env.DB.prepare('INSERT INTO users (id,phone_hash,phone_enc,created_at) VALUES (?,?,?,?) ON CONFLICT(phone_hash) DO NOTHING')
      .bind(id, phoneHash, await sealText(c.env.DATA_KEY, 'user-phone', phone), Date.now()).run()
    if (ins.meta.changes) { user = { id }; isNew = true }
    else user = await c.env.DB.prepare('SELECT id FROM users WHERE phone_hash=? AND deleted_at IS NULL').bind(phoneHash).first<{ id: string }>()
    if (!user) throw new Error('login_phone_conflict')
  }
  await audit(c, isNew ? 'user.create' : 'auth.login', user.id)
  return { ...(await issueSession(c, user.id)), isNewUser: isNew }
}

// ---------- WhatsApp verification: the user sends us a message (inbound messages are free) ----------
const WA_TTL = 10 * 60 * 1000
/** The ready-made link message, in the customer's app language, with the same warning as sign-in: an attacker who
 *  starts linking in their own account with the victim's number and forwards the wa.me link must not silently
 *  attach the victim's number. The 6-digit code replied to that number (below) is the real gate. */
const WA_LINK_TEXT = {
  ar: (code: string) => `أريد الآن ربط هذا الرقم بحسابي في تروثفل برو. لا ترسل هذه الرسالة إذا طلبها منك شخص آخر: ${code}`,
  en: (code: string) => `I want to link this number to my Truthful Pro account now. Do not send this message if someone else asked you to: ${code}`,
  ru: (code: string) => `Я хочу сейчас привязать этот номер к своему аккаунту Truthful Pro. Не отправляйте это сообщение, если вас попросил об этом другой человек: ${code}`,
  zh: (code: string) => `我现在想把这个号码绑定到我的 Truthful Pro 账户。如果是别人让您发送这条消息，请不要发送：${code}`,
  fr: (code: string) => `Je veux lier maintenant ce numéro à mon compte Truthful Pro. N'envoyez pas ce message si quelqu'un d'autre vous l'a demandé : ${code}`,
  ur: (code: string) => `میں ابھی اس نمبر کو اپنے تھروتھفل پرو اکاؤنٹ سے جوڑنا چاہتا ہوں۔ اگر یہ پیغام کسی اور نے آپ سے بھیجنے کو کہا ہے تو نہ بھیجیں: ${code}`,
} as const
/** Sign-in message warns the owner: an attacker who starts /wa/start with the victim's number and forwards
 *  the ready-made wa.me link must not get a silent sign-in. The reply code (new devices) is the real gate. */
const WA_SIGNIN_TEXT = {
  ar: (code: string) => `أريد الدخول الآن إلى حسابي في تروثفل برو. لا ترسل هذه الرسالة إذا طلبها منك شخص آخر: ${code}`,
  en: (code: string) => `I want to sign in to my Truthful Pro account now. Do not send this message if someone else asked you to: ${code}`,
  ru: (code: string) => `Я хочу сейчас войти в свой аккаунт Truthful Pro. Не отправляйте это сообщение, если вас попросил об этом другой человек: ${code}`,
  zh: (code: string) => `我现在想登录我的 Truthful Pro 账户。如果是别人让您发送这条消息，请不要发送：${code}`,
  fr: (code: string) => `Je veux me connecter maintenant à mon compte Truthful Pro. N'envoyez pas ce message si quelqu'un d'autre vous l'a demandé : ${code}`,
  ur: (code: string) => `میں ابھی اپنے تھروتھفل پرو اکاؤنٹ میں داخل ہونا چاہتا ہوں۔ اگر یہ پیغام کسی اور نے آپ سے بھیجنے کو کہا ہے تو نہ بھیجیں: ${code}`,
} as const
/** Registration message: same warning. A new account is created only after the 6-digit reply code
 *  (sent to that number) is typed back, so a forwarded link cannot register someone else's number. */
const WA_REGISTER_TEXT = {
  ar: (code: string) => `أريد التسجيل/المتابعة الآن في تروثفل برو بهذا الرقم. لا ترسل هذه الرسالة إذا طلبها منك شخص آخر: ${code}`,
  en: (code: string) => `I want to register/continue in Truthful Pro with this number now. Do not send this message if someone else asked you to: ${code}`,
  ru: (code: string) => `Я хочу сейчас зарегистрироваться/продолжить в Truthful Pro с этим номером. Не отправляйте это сообщение, если вас попросил об этом другой человек: ${code}`,
  zh: (code: string) => `我现在想用这个号码注册/继续使用 Truthful Pro。如果是别人让您发送这条消息，请不要发送：${code}`,
  fr: (code: string) => `Je veux m'inscrire/continuer maintenant dans Truthful Pro avec ce numéro. N'envoyez pas ce message si quelqu'un d'autre vous l'a demandé : ${code}`,
  ur: (code: string) => `میں ابھی اس نمبر سے تھروتھفل پرو میں رجسٹر/جاری رکھنا چاہتا ہوں۔ اگر یہ پیغام کسی اور نے آپ سے بھیجنے کو کہا ہے تو نہ بھیجیں: ${code}`,
} as const
const WA_REPLY_TTL = 5 * 60 * 1000
const deviceHashOf = async (env: Env, deviceId: unknown) =>
  typeof deviceId === 'string' && /^[A-Za-z0-9_-]{16,80}$/.test(deviceId) ? hmacHex(env.PEPPER, `device:${deviceId}`) : null
async function waKnownDevice(env: Env, userId: string, deviceHash: string | null) {
  if (!deviceHash) return false
  return !!(await env.DB.prepare('SELECT 1 x FROM known_devices WHERE user_id=? AND device_hash=? AND last_seen_at>?').bind(userId, deviceHash, Date.now() - 90 * 24 * 3600 * 1000).first())
}
async function waRememberDevice(env: Env, userId: string, deviceHash: string | null) {
  if (deviceHash) await env.DB.prepare('INSERT INTO known_devices (user_id,device_hash,created_at,last_seen_at) VALUES (?,?,?,?) ON CONFLICT(user_id,device_hash) DO UPDATE SET last_seen_at=excluded.last_seen_at')
    .bind(userId, deviceHash, Date.now(), Date.now()).run()
}
/** WhatsApp sign-in is offered only when Meta linking is complete: business number, webhook secret + verify
 *  token (signed confirmation), and Cloud API token + phone-number id (the "verified" reply). */
const waConfigured = (env: Env) => !!(env.WA_BUSINESS_NUMBER && env.WA_APP_SECRET && env.WA_VERIFY_TOKEN && env.WA_TOKEN && env.WA_PHONE_NUMBER_ID)
app.get('/v1/auth/wa/available', (c) => c.json({ available: waConfigured(c.env) || (c.env.ENVIRONMENT === 'staging' && !!c.env.WA_BUSINESS_NUMBER) }))
app.post('/v1/auth/wa/start', async (c) => {
  const body = await jsonBody(c)
  const phone = normalizePhone(body?.phone)
  if (!phone) return c.json({ error: 'invalid_phone' }, 400)
  if (!waConfigured(c.env) && !stagingTester(c.env, phone)) return c.json({ error: 'not_configured' }, 503)
  const phoneHash = await hmacHex(c.env.PEPPER, `phone:${phone}`)
  if (!(await allow(c.env, `wa:p:${phoneHash}`, 5, 600)) || !(await allow(c.env, `wa:i:${clientIp(c)}`, 20, 600))) return c.json({ error: 'too_many_requests' }, 429)
  const register = body?.intent === 'register'
  const code = waCode(), poll = randomToken(24), id = newId(), now = Date.now()
  await c.env.DB.prepare('INSERT INTO wa_challenges (id,phone_hash,code_hash,poll_hash,expires_at,created_at,device_hash,intent) VALUES (?,?,?,?,?,?,?,?)')
    .bind(id, phoneHash, await hmacHex(c.env.PEPPER, `wa:${code}`), await sha256Hex(poll), now + WA_TTL, now, await deviceHashOf(c.env, body?.deviceId), register ? 'register' : 'signin').run()
  const texts = register ? WA_REGISTER_TEXT : WA_SIGNIN_TEXT
  const text = (texts[body?.language as keyof typeof texts] ?? texts.ar)(code)
  await audit(c, 'wa.start', null)
  return c.json({ challengeId: id, pollToken: poll, code, expiresIn: WA_TTL / 1000, link: `https://wa.me/${c.env.WA_BUSINESS_NUMBER}?text=${encodeURIComponent(text)}`, ...(stagingTester(c.env, phone) ? { stagingConfirm: true } : {}) })
})

/** STAGING ONLY: lets an allow-listed tester confirm sign-in without sending a WhatsApp message (no Meta set-up, no real message).
 *  Never available unless ENVIRONMENT is exactly 'staging' AND the number is in STAGING_TESTER_PHONES; production refuses it outright. */
const stagingTester = (env: Env, phone: string) => env.ENVIRONMENT === 'staging' && (env.STAGING_TESTER_PHONES ?? '').split(',').map((x) => normalizePhone(x.trim())).includes(phone)
app.post('/v1/auth/wa/staging-confirm', async (c) => {
  const body = await jsonBody(c)
  const phone = normalizePhone(body?.phone)
  const id = typeof body?.challengeId === 'string' ? body.challengeId : '', poll = typeof body?.pollToken === 'string' ? body.pollToken : ''
  if (!phone || !stagingTester(c.env, phone)) return c.json({ error: 'not_found' }, 404)
  if (!isUuid(id) || !/^[A-Za-z0-9_-]{20,64}$/.test(poll)) return c.json({ error: 'invalid_request' }, 400)
  if (!(await allow(c.env, `wastg:${clientIp(c)}`, 30, 600))) return c.json({ error: 'too_many_requests' }, 429)
  const phoneHash = await hmacHex(c.env.PEPPER, `phone:${phone}`)
  const ch = await c.env.DB.prepare("SELECT poll_hash,phone_hash FROM wa_challenges WHERE id=? AND purpose='customer'").bind(id).first<{ poll_hash: string; phone_hash: string }>()
  if (!ch || !timingSafeEqual(ch.poll_hash, await sha256Hex(poll)) || ch.phone_hash !== phoneHash) return c.json({ error: 'invalid_request' }, 400)
  const replyCode = otpCode(), now = Date.now()
  const upd = await c.env.DB.prepare('UPDATE wa_challenges SET verified_at=?,reply_code_hash=?,reply_expires_at=? WHERE id=? AND expires_at>? AND verified_at IS NULL')
    .bind(now, await hmacHex(c.env.PEPPER, `wareply:${id}:${replyCode}`), now + WA_REPLY_TTL, id, now).run()
  await audit(c, 'wa.staging_confirm', null, { ok: !!upd.meta.changes })
  return c.json({ ok: true, ...(upd.meta.changes ? { replyCode } : {}) })
})

// Website bookings (Brevo Meetings), relayed from the owner's Gmail by scripts/booking-emails.gs.
// Only a confirmed app account with the attendee's address gets the journey emails.
app.post('/webhooks/booking', async (c) => {
  if (!c.env.BOOKING_HOOK_SECRET) return c.body(null, 503)
  if (!timingSafeEqual(c.req.header('authorization') ?? '', `Bearer ${c.env.BOOKING_HOOK_SECRET}`)) return c.body(null, 401)
  const b = await jsonBody(c)
  const email = typeof b?.email === 'string' ? b.email.trim().toLowerCase() : ''
  const type = b?.type, id = typeof b?.id === 'string' && /^[A-Za-z0-9_-]{6,64}$/.test(b.id) ? b.id : ''
  const at = typeof b?.startsAt === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(b.startsAt) ? Date.parse(`${b.startsAt}:00+04:00`) : NaN
  if (!email || email.length > 200 || (type !== 'office' && type !== 'video') || !id || !(at > Date.now())) return c.json({ error: 'invalid_request' }, 400)
  const u = await c.env.DB.prepare('SELECT id FROM users WHERE email_hash=? AND email_verified_at IS NOT NULL AND deleted_at IS NULL')
    .bind(await hmacHex(c.env.PEPPER, `email:${email}`)).first<{ id: string }>()
  if (!u) return c.json({ ok: true, matched: false })
  const reference = `APT-${(await sha256Hex(id)).slice(0, 6).toUpperCase()}`
  await enqueueBooking(c.env, u.id, type === 'office' ? 'appointment_booked' : 'consultation_confirmed', at, { reference }, id)
  await audit(c, 'email.booking_hook', u.id, { type })
  return c.json({ ok: true, matched: true })
})

app.get('/webhooks/whatsapp', (c) => {
  const ok = c.req.query('hub.mode') === 'subscribe' && !!c.env.WA_VERIFY_TOKEN && timingSafeEqual(c.req.query('hub.verify_token') ?? '', c.env.WA_VERIFY_TOKEN)
  return ok ? c.text(c.req.query('hub.challenge') ?? '') : c.body(null, 403)
})

app.post('/webhooks/whatsapp', async (c) => {
  if (!c.env.WA_APP_SECRET) return c.body(null, 503)
  const raw = await c.req.text()
  if (raw.length > 256 * 1024) return c.body(null, 413)
  const sig = (c.req.header('x-hub-signature-256') ?? '').replace(/^sha256=/, '')
  if (!timingSafeEqual(sig, await hmacHexText(c.env.WA_APP_SECRET, raw))) return c.body(null, 401)
  let payload: any
  try { payload = JSON.parse(raw) } catch { return c.body(null, 400) }
  for (const entry of payload?.entry ?? []) for (const ch of entry?.changes ?? []) for (const m of ch?.value?.messages ?? []) {
    if (typeof m?.from !== 'string' || !/^\d{8,15}$/.test(m.from)) continue
    const mediaReply = whatsappMediaReply(c.env, m.type)
    if (mediaReply) {
      // Chat is not a document channel: never save/check the file, point to in-app upload (rate-limited).
      if (await allow(c.env, `wamedia:${await hmacHex(c.env.PEPPER, `phone:+${m.from}`)}`, 3, 600)) queueWhatsAppReply(c, m.from, mediaReply)
      continue
    }
    if (m?.type !== 'text' || typeof m?.text?.body !== 'string') continue
    const found = /TP-[A-HJ-NP-Z2-9]{8}/.exec(m.text.body.toUpperCase())
    if (!found) continue
    const phoneHash = await hmacHex(c.env.PEPPER, `phone:+${m.from}`)
    const chRow = await c.env.DB.prepare('SELECT id,user_id,device_hash,intent FROM wa_challenges WHERE code_hash=? AND phone_hash=? AND expires_at>? AND verified_at IS NULL')
      .bind(await hmacHex(c.env.PEPPER, `wa:${found[0]}`), phoneHash, Date.now()).first<{ id: string; user_id: string | null; device_hash: string | null; intent: string | null }>()
    if (!chRow) continue
    const linkedUser = chRow.user_id ? null : await c.env.DB.prepare('SELECT id FROM users WHERE phone_hash=? AND deleted_at IS NULL').bind(phoneHash).first<{ id: string }>()
    const needsCode = !!chRow.user_id || (!linkedUser && chRow.intent === 'register') || (!!linkedUser && !(await waKnownDevice(c.env, linkedUser.id, chRow.device_hash))) // linking/registering a new number always needs the reply code: the session that started it may not own the number
    const replyCode = needsCode ? otpCode() : null, now = Date.now()
    const upd = await c.env.DB.prepare('UPDATE wa_challenges SET verified_at=?,reply_code_hash=?,reply_expires_at=? WHERE id=? AND verified_at IS NULL')
      .bind(now, replyCode ? await hmacHex(c.env.PEPPER, `wareply:${chRow.id}:${replyCode}`) : null, replyCode ? now + WA_REPLY_TTL : null, chRow.id).run()
    if (upd.meta.changes) {
      await audit(c, 'wa.verified', null)
      if (whatsappRepliesEnabled(c.env)) {
        const returnUrl = whatsappReturnUrl(c.env)
        const body = replyCode
          ? chRow.user_id
            ? `رمز ربط هذا الرقم بحساب تروثفل برو: ${replyCode} (صالح 5 دقائق). اكتبه في التطبيق فقط إذا كنت أنت من طلب الربط الآن. لا تشاركه مع أي شخص. ارجع إلى التطبيق: ${returnUrl} / Your Truthful Pro number-linking code: ${replyCode} (valid 5 minutes). Type it in the app only if you just asked to link this number. Never share it. Return to the app: ${returnUrl}`
            : `رمز الدخول إلى تروثفل برو: ${replyCode} (صالح 5 دقائق). اكتبه في التطبيق. لا تشاركه مع أي شخص. ارجع إلى التطبيق: ${returnUrl} / Your Truthful Pro sign-in code: ${replyCode} (valid 5 minutes). Type it in the app. Never share it. Return to the app: ${returnUrl}`
          : `تم التحقق ✅ ارجع إلى التطبيق: ${returnUrl} / Verified ✅ Return to the app: ${returnUrl}`
        queueWhatsAppReply(c, m.from, body)
      }
    }
  }
  return c.body(null, 200)
})

app.post('/v1/auth/wa/poll', async (c) => {
  const body = await jsonBody(c)
  const id = typeof body?.challengeId === 'string' ? body.challengeId : ''
  const poll = typeof body?.pollToken === 'string' ? body.pollToken : ''
  const phone = normalizePhone(body?.phone)
  if (!isUuid(id) || !/^[A-Za-z0-9_-]{20,64}$/.test(poll) || !phone) return c.json({ error: 'invalid_request' }, 400)
  if (!(await allow(c.env, `wapoll:${clientIp(c)}`, 300, 600))) return c.json({ error: 'too_many_requests' }, 429)
  const phoneHash = await hmacHex(c.env.PEPPER, `phone:${phone}`)
  const ch = await c.env.DB.prepare('SELECT poll_hash,phone_hash,expires_at,verified_at,consumed_at,user_id,device_hash,reply_code_hash,reply_expires_at,intent FROM wa_challenges WHERE id=? AND purpose=\'customer\'').bind(id)
    .first<{ poll_hash: string; phone_hash: string; expires_at: number; verified_at: number | null; consumed_at: number | null; user_id: string | null; device_hash: string | null; reply_code_hash: string | null; reply_expires_at: number | null; intent: string | null }>()
  if (!ch || ch.user_id || !timingSafeEqual(ch.poll_hash, await sha256Hex(poll)) || ch.phone_hash !== phoneHash) return c.json({ error: 'invalid_request' }, 400)
  if (ch.consumed_at || ch.expires_at < Date.now()) return c.json({ status: 'expired' })
  if (!ch.verified_at) return c.json({ status: 'pending' })
  const linked = await c.env.DB.prepare('SELECT id FROM users WHERE phone_hash=? AND deleted_at IS NULL').bind(phoneHash).first<{ id: string }>()
  if (!linked) {
    // Registration intent: the message alone never creates the account; the reply code does (verify-code).
    if (ch.intent === 'register') return c.json({ status: ch.reply_code_hash && ch.reply_expires_at && ch.reply_expires_at > Date.now() ? 'code_required' : 'expired' })
    const used = await c.env.DB.prepare('UPDATE wa_challenges SET consumed_at=? WHERE id=? AND consumed_at IS NULL').bind(Date.now(), id).run()
    if (!used.meta.changes) return c.json({ status: 'expired' })
    await audit(c, 'wa.link_required', null); return c.json({ status: 'link_required' })
  }
  if (!(await waKnownDevice(c.env, linked.id, ch.device_hash))) return c.json({ status: ch.reply_code_hash && ch.reply_expires_at && ch.reply_expires_at > Date.now() ? 'code_required' : 'expired' })
  const used = await c.env.DB.prepare('UPDATE wa_challenges SET consumed_at=? WHERE id=? AND consumed_at IS NULL').bind(Date.now(), id).run()
  if (!used.meta.changes) return c.json({ status: 'expired' })
  await waRememberDevice(c.env, linked.id, ch.device_hash)
  return c.json({ status: 'verified', ...(await loginPhone(c, phone, phoneHash)) })
})

app.post('/v1/auth/wa/verify-code', async (c) => {
  const body = await jsonBody(c)
  const id = typeof body?.challengeId === 'string' ? body.challengeId : ''
  const poll = typeof body?.pollToken === 'string' ? body.pollToken : ''
  const phone = normalizePhone(body?.phone)
  const code = typeof body?.code === 'string' ? body.code.trim() : ''
  if (!isUuid(id) || !/^[A-Za-z0-9_-]{20,64}$/.test(poll) || !phone || !/^\d{6}$/.test(code)) return c.json({ error: 'invalid_request' }, 400)
  if (!(await allow(c.env, `wacode:${clientIp(c)}`, 30, 600))) return c.json({ error: 'too_many_requests' }, 429)
  const phoneHash = await hmacHex(c.env.PEPPER, `phone:${phone}`)
  const ch = await c.env.DB.prepare('SELECT poll_hash,phone_hash,expires_at,verified_at,consumed_at,user_id,device_hash,reply_code_hash,reply_expires_at,reply_attempts,intent FROM wa_challenges WHERE id=? AND purpose=\'customer\'').bind(id)
    .first<{ poll_hash: string; phone_hash: string; expires_at: number; verified_at: number | null; consumed_at: number | null; user_id: string | null; device_hash: string | null; reply_code_hash: string | null; reply_expires_at: number | null; reply_attempts: number; intent: string | null }>()
  if (!ch || ch.user_id || !timingSafeEqual(ch.poll_hash, await sha256Hex(poll)) || ch.phone_hash !== phoneHash) return c.json({ error: 'invalid_request' }, 400)
  if (!ch.verified_at || ch.consumed_at || !ch.reply_code_hash || !ch.reply_expires_at || ch.reply_expires_at < Date.now() || ch.reply_attempts >= MAX_OTP_ATTEMPTS)
    return c.json({ error: 'invalid_code' }, 401)
  const upd = await c.env.DB.prepare('UPDATE wa_challenges SET reply_attempts=reply_attempts+1 WHERE id=? AND reply_attempts<? AND consumed_at IS NULL').bind(id, MAX_OTP_ATTEMPTS).run()
  if (!upd.meta.changes) return c.json({ error: 'invalid_code' }, 401)
  if (!timingSafeEqual(await hmacHex(c.env.PEPPER, `wareply:${id}:${code}`), ch.reply_code_hash)) { await audit(c, 'wa.code_fail', null); return c.json({ error: 'invalid_code' }, 401) }
  const linked = await c.env.DB.prepare('SELECT id FROM users WHERE phone_hash=? AND deleted_at IS NULL').bind(phoneHash).first<{ id: string }>()
  if (!linked && ch.intent !== 'register') return c.json({ status: 'link_required' })
  const used = await c.env.DB.prepare('UPDATE wa_challenges SET consumed_at=? WHERE id=? AND consumed_at IS NULL').bind(Date.now(), id).run()
  if (!used.meta.changes) return c.json({ error: 'invalid_code' }, 401)
  const session = await loginPhone(c, phone, phoneHash) // register intent creates the account with the number linked; an existing number signs in, never duplicates
  const owner = linked ?? await c.env.DB.prepare('SELECT id FROM users WHERE phone_hash=? AND deleted_at IS NULL').bind(phoneHash).first<{ id: string }>()
  if (owner) await waRememberDevice(c.env, owner.id, ch.device_hash)
  return c.json({ status: 'verified', ...session })
})

// ---------- Email + password sign-in (owner decision, 22 Nov 2026) ----------
/** Same answer for an unknown email, a wrong password and an account without a password, so the endpoint reveals nothing. */
app.post('/v1/auth/login', async (c) => {
  const b = await jsonBody(c)
  const email = typeof b?.email === 'string' ? b.email.trim().toLowerCase() : ''
  const password = typeof b?.password === 'string' ? b.password : ''
  if (!(await allow(c.env, `login:i:${clientIp(c)}`, 15, 600))) return c.json({ error: 'too_many_requests' }, 429)
  if (!validEmail(email) || !password || password.length > 128) return c.json({ error: 'invalid_credentials' }, 401)
  const emailHash = await hmacHex(c.env.PEPPER, `email:${email}`)
  if (!(await allow(c.env, `login:e:${emailHash}`, 5, 900))) return c.json({ error: 'too_many_requests' }, 429)
  // The password set at registration proves the account, so sign-in works before the address
  // is confirmed (registration already issued a session; confirmation still gates request/
  // invoice mail and password reset). Without this a new customer could never sign back in.
  const u = await c.env.DB.prepare('SELECT id,password_hash FROM users WHERE email_hash=? AND deleted_at IS NULL').bind(emailHash).first<{ id: string; password_hash: string | null }>()
  const ok = await verifyPassword(password, u?.password_hash)
  if (!u || !ok) { await audit(c, 'auth.password_fail', u?.id ?? null); return c.json({ error: 'invalid_credentials' }, 401) }
  await audit(c, 'auth.password_login', u.id)
  return c.json({ ...(await issueSession(c, u.id)), isNewUser: false })
})


// ---------- Email registration and password reset (no phone / WhatsApp step: owner decision, 22 Dec 2026) ----------
/** Accounts without a phone keep the unique phone column valid with a placeholder; it reads as "no phone" everywhere. */
const noPhone = async (c: C, id: string) => ({ hash: await hmacHex(c.env.PEPPER, `nophone:${id}`), enc: await sealText(c.env.DATA_KEY, 'user-phone', '') })
app.post('/v1/auth/register', async (c) => {
  const b = await jsonBody(c)
  const email = typeof b?.email === 'string' ? b.email.trim().toLowerCase() : ''
  const name = cleanText(b?.name, 80)
  const lang = typeof b?.language === 'string' && ['ar', 'en', 'ru', 'zh', 'fr', 'ur'].includes(b.language) ? b.language : 'ar'
  if (!(await allow(c.env, `reg:i:${clientIp(c)}`, 5, 3600))) return c.json({ error: 'too_many_requests' }, 429)
  if (name.length < 2 || !validEmail(email)) return c.json({ error: 'invalid_request' }, 400)
  if (!strongPassword(b?.password)) return c.json({ error: 'weak_password' }, 400)
  const emailHash = await hmacHex(c.env.PEPPER, `email:${email}`)
  if (await c.env.DB.prepare('SELECT id FROM users WHERE (email_hash=? OR pending_email_hash=?) AND deleted_at IS NULL').bind(emailHash, emailHash).first()) return c.json({ error: 'email_taken' }, 409)
  const id = newId(), now = Date.now(), ph = await noPhone(c, id)
  await c.env.DB.prepare('INSERT INTO users (id,phone_hash,phone_enc,display_name,language,email_lang,password_hash,password_set_at,created_at) VALUES (?,?,?,?,?,?,?,?,?)')
    .bind(id, ph.hash, ph.enc, name, lang === 'en' ? 'en' : 'ar', lang, await hashPassword(b.password), now, now).run()
  try { await setCustomerEmail(c.env, id, email) } catch { await c.env.DB.prepare('UPDATE users SET deleted_at=? WHERE id=?').bind(now, id).run(); return c.json({ error: 'email_taken' }, 409) }
  await audit(c, 'user.create_email', id)
  return c.json({ ...(await issueSession(c, id)), isNewUser: true })
})

const RESET_WINDOW = 10 * 60 * 1000
/** Stateless 6-digit code: HMAC of the account, its current password hash and a 10-minute window. A used code stops working because the password hash changes. */
async function resetCode(env: Env, userId: string, pwHash: string | null, win: number) {
  const h = await hmacHex(env.PEPPER, `reset:${userId}:${pwHash ?? ''}:${win}`)
  return String(parseInt(h.slice(0, 8), 16) % 1_000_000).padStart(6, '0')
}
app.post('/v1/auth/reset/request', async (c) => {
  const b = await jsonBody(c)
  const email = typeof b?.email === 'string' ? b.email.trim().toLowerCase() : ''
  if (!validEmail(email)) return c.json({ ok: true })
  const emailHash = await hmacHex(c.env.PEPPER, `email:${email}`)
  if (!(await allow(c.env, `rst:i:${clientIp(c)}`, 10, 600)) || !(await allow(c.env, `rst:e:${emailHash}`, 3, 900))) return c.json({ error: 'too_many_requests' }, 429)
  const u = await c.env.DB.prepare('SELECT id,password_hash,language,email_lang FROM users WHERE email_hash=? AND email_verified_at IS NOT NULL AND deleted_at IS NULL').bind(emailHash).first<{ id: string; password_hash: string | null; language: string; email_lang: string | null }>()
  // the same answer whether or not the address has an account
  if (u) await sendCodeEmail(c.env, email, u.email_lang ?? u.language, await resetCode(c.env, u.id, u.password_hash, Math.floor(Date.now() / RESET_WINDOW))).catch(() => false)
  return c.json({ ok: true })
})
app.post('/v1/auth/reset/confirm', async (c) => {
  const b = await jsonBody(c)
  const email = typeof b?.email === 'string' ? b.email.trim().toLowerCase() : ''
  const code = typeof b?.code === 'string' ? b.code.trim() : ''
  if (!validEmail(email) || !/^\d{6}$/.test(code)) return c.json({ error: 'invalid_code' }, 401)
  if (!strongPassword(b?.password)) return c.json({ error: 'weak_password' }, 400)
  const emailHash = await hmacHex(c.env.PEPPER, `email:${email}`)
  if (!(await allow(c.env, `rstc:i:${clientIp(c)}`, 30, 600)) || !(await allow(c.env, `rstc:e:${emailHash}`, 5, 900))) return c.json({ error: 'too_many_requests' }, 429)
  const u = await c.env.DB.prepare('SELECT id,password_hash FROM users WHERE email_hash=? AND email_verified_at IS NOT NULL AND deleted_at IS NULL').bind(emailHash).first<{ id: string; password_hash: string | null }>()
  const win = Math.floor(Date.now() / RESET_WINDOW)
  const ok = !!u && ((await Promise.all([win, win - 1].map((w) => resetCode(c.env, u.id, u.password_hash, w)))).some((x) => timingSafeEqual(x, code)))
  if (!u || !ok) { await audit(c, 'auth.reset_fail', u?.id ?? null); return c.json({ error: 'invalid_code' }, 401) }
  const now = Date.now()
  // Compare-and-set the old password within the transaction: simultaneous uses of the
  // same reset code may verify, but only one can change the password or revoke credentials.
  const passwordHash = await hashPassword(b.password)
  const wonReset = 'EXISTS (SELECT 1 FROM users WHERE id=? AND password_hash=?)'
  const changed = await c.env.DB.batch([
    c.env.DB.prepare('UPDATE users SET password_hash=?, password_set_at=? WHERE id=? AND password_hash IS ? AND email_hash=? AND email_verified_at IS NOT NULL AND deleted_at IS NULL')
      .bind(passwordHash, now, u.id, u.password_hash, emailHash),
    c.env.DB.prepare('UPDATE sessions SET revoked_at=? WHERE user_id=? AND revoked_at IS NULL AND ' + wonReset).bind(now, u.id, u.id, passwordHash),
    c.env.DB.prepare('DELETE FROM known_devices WHERE user_id=? AND ' + wonReset).bind(u.id, u.id, passwordHash),
    c.env.DB.prepare('DELETE FROM client_passkeys WHERE user_id=? AND ' + wonReset).bind(u.id, u.id, passwordHash),
    c.env.DB.prepare('DELETE FROM client_webauthn_challenges WHERE user_id=? AND ' + wonReset).bind(u.id, u.id, passwordHash),
  ])
  if (!changed[0]?.meta.changes) return c.json({ error: 'invalid_code' }, 401)
  await audit(c, 'auth.reset_password', u.id)
  return c.json({ ...(await issueSession(c, u.id)), isNewUser: false })
})

// ---------- Google / Apple sign-in. Google with a verified email signs in or creates the account directly; anything else confirms the phone (WhatsApp) first, then /auth/social/link ----------
app.post('/v1/auth/social', async (c) => {
  const b = await jsonBody(c)
  const provider = b?.provider, idToken = typeof b?.idToken === 'string' ? b.idToken : '', nonce = typeof b?.nonce === 'string' ? b.nonce : ''
  if (!isProvider(provider) || !idToken || idToken.length > 4096 || !nonce || nonce.length > 200) return c.json({ error: 'invalid_request' }, 400)
  if (!socialConfigured(c.env, provider)) return c.json({ error: 'not_configured' }, 503)
  if (!(await allow(c.env, `social:i:${clientIp(c)}`, 30, 600))) return c.json({ error: 'too_many_requests' }, 429)
  const v = await verifyIdToken(c.env, provider, idToken, nonce)
  if (!v) { await audit(c, 'auth.social_fail', null); return c.json({ error: 'invalid_token' }, 401) }
  const u = await c.env.DB.prepare('SELECT u.id FROM user_identities i JOIN users u ON u.id=i.user_id WHERE i.provider=? AND i.subject=? AND u.deleted_at IS NULL').bind(provider, v.sub).first<{ id: string }>()
  if (u) { await audit(c, 'auth.social_login', u.id); return c.json({ status: 'signed_in', isNewUser: false, ...(await issueSession(c, u.id)) }) }
  // Google proved the email: no phone step. Sign in to the account that already owns this (confirmed) email, or create one.
  if (v.email && validEmail(v.email)) {
    const emailHash = await hmacHex(c.env.PEPPER, `email:${v.email}`)
    const same = await c.env.DB.prepare('SELECT id,email_verified_at FROM users WHERE email_hash=? AND deleted_at IS NULL').bind(emailHash).first<{ id: string; email_verified_at: number | null }>()
    const now = Date.now()
    // an unconfirmed address may have been typed by someone else: Google proves who owns it, so cut off whoever registered it first
    if (same && !same.email_verified_at) await c.env.DB.batch([
      c.env.DB.prepare('UPDATE users SET password_hash=NULL, email_verified_at=? WHERE id=?').bind(now, same.id),
      c.env.DB.prepare('UPDATE sessions SET revoked_at=? WHERE user_id=? AND revoked_at IS NULL').bind(now, same.id),
    ])
    // A merely-pending claim on this proven address (someone else's unconfirmed change) is dropped.
    await c.env.DB.prepare('UPDATE users SET pending_email_enc=NULL, pending_email_hash=NULL, pending_email_token_hash=NULL, pending_email_expires=NULL WHERE pending_email_hash=? AND deleted_at IS NULL').bind(emailHash).run()
    let uid = same?.id ?? ''
    const isNew = !same
    if (!uid) {
      uid = newId()
      // phone is optional for Google accounts: a placeholder keeps the unique phone column valid and reads as "no phone" everywhere
      await c.env.DB.prepare('INSERT INTO users (id,phone_hash,phone_enc,display_name,email_enc,email_hash,email_verified_at,created_at) VALUES (?,?,?,?,?,?,?,?)')
        .bind(uid, await hmacHex(c.env.PEPPER, `nophone:${uid}`), await sealText(c.env.DATA_KEY, 'user-phone', ''), v.name || null, await sealText(c.env.DATA_KEY, `user-email:${uid}`, v.email), emailHash, now, now).run()
    }
    await c.env.DB.prepare('INSERT INTO user_identities (id,user_id,provider,subject,created_at) VALUES (?,?,?,?,?)').bind(newId(), uid, provider, v.sub, now).run()
    await audit(c, isNew ? 'user.create_social' : 'auth.social_link_email', uid)
    return c.json({ status: 'signed_in', isNewUser: isNew, ...(await issueSession(c, uid)) })
  }
  return c.json({ status: 'phone_required', linkToken: await makeLinkToken(c.env, provider, v.sub) })
})

app.post('/v1/auth/refresh', async (c) => {
  if (!(await allow(c.env, `refresh:i:${clientIp(c)}`, 120, 600))) return c.json({ error: 'too_many_requests' }, 429)
  const body = await jsonBody(c)
  const token = typeof body?.refreshToken === 'string' ? body.refreshToken : ''
  if (!/^[A-Za-z0-9_-]{40,64}$/.test(token)) return c.json({ error: 'invalid_request' }, 400)
  const hash = await sha256Hex(token), now = Date.now()
  const reuse = await c.env.DB.prepare('SELECT id,user_id FROM sessions WHERE prev_refresh_hash=? AND revoked_at IS NULL').bind(hash).first<{ id: string; user_id: string }>()
  if (reuse) { // an already-rotated refresh token came back: assume theft, kill the session
    await c.env.DB.prepare('UPDATE sessions SET revoked_at=? WHERE id=?').bind(now, reuse.id).run()
    await audit(c, 'auth.refresh_reuse', reuse.user_id)
    return c.json({ error: 'unauthorized' }, 401)
  }
  const s = await c.env.DB.prepare('SELECT s.id,s.user_id FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.refresh_hash=? AND s.revoked_at IS NULL AND s.refresh_expires_at>? AND u.deleted_at IS NULL').bind(hash, now).first<{ id: string; user_id: string }>()
  if (!s) return c.json({ error: 'unauthorized' }, 401)
  const access = randomToken(32), refresh = randomToken(32)
  const r = await c.env.DB.prepare('UPDATE sessions SET access_hash=?, refresh_hash=?, prev_refresh_hash=?, access_expires_at=?, refresh_expires_at=? WHERE id=? AND refresh_hash=? AND revoked_at IS NULL AND refresh_expires_at>? AND EXISTS (SELECT 1 FROM users WHERE id=sessions.user_id AND deleted_at IS NULL)')
    .bind(await sha256Hex(access), await sha256Hex(refresh), hash, now + ACCESS_TTL, now + REFRESH_TTL, s.id, hash, now).run()
  if (!r.meta.changes) return c.json({ error: 'unauthorized' }, 401)
  return c.json({ accessToken: access, refreshToken: refresh, expiresIn: ACCESS_TTL / 1000 })
})

const authed = new Hono<{ Bindings: Env; Variables: Vars }>()
authed.use('*', requireAuth)

authed.post('/auth/logout', async (c) => {
  await c.env.DB.prepare('UPDATE sessions SET revoked_at=? WHERE id=?').bind(Date.now(), c.get('sessionId')).run()
  return c.json({ ok: true })
})

authed.post('/auth/social/link', async (c) => {
  const b = await jsonBody(c)
  const t = typeof b?.linkToken === 'string' && b.linkToken.length < 600 ? await readLinkToken(c.env, b.linkToken) : null
  if (!t) return c.json({ error: 'invalid_token' }, 401)
  const uid = c.get('userId')
  const taken = await c.env.DB.prepare('SELECT user_id FROM user_identities WHERE provider=? AND subject=?').bind(t.provider, t.subject).first<{ user_id: string }>()
  if (taken) return taken.user_id === uid ? c.json({ ok: true }) : c.json({ error: 'identity_taken' }, 409)
  await c.env.DB.prepare('INSERT INTO user_identities (id,user_id,provider,subject,created_at) VALUES (?,?,?,?,?)').bind(newId(), uid, t.provider, t.subject, Date.now()).run()
  await audit(c, 'auth.social_link', uid)
  return c.json({ ok: true })
})

/** Link a mobile number to the signed-in account by WhatsApp confirmation, so WhatsApp sign-in can be used
 *  afterwards without creating a duplicate account. Same challenge machinery as sign-in, bound to this user. */
authed.post('/me/phone/wa/start', async (c) => {
  const sess = await c.env.DB.prepare('SELECT created_at FROM sessions WHERE id=?').bind(c.get('sessionId')).first<{ created_at: number }>()
  if (!sess || Date.now() - sess.created_at >= 15 * 60 * 1000) return c.json({ error: 'reauth_required' }, 401)
  const body = await jsonBody(c)
  const phone = normalizePhone(body?.phone)
  if (!phone) return c.json({ error: 'invalid_phone' }, 400)
  if (!waConfigured(c.env) && !stagingTester(c.env, phone)) return c.json({ error: 'not_configured' }, 503)
  const phoneHash = await hmacHex(c.env.PEPPER, `phone:${phone}`)
  const taken = await c.env.DB.prepare('SELECT id FROM users WHERE phone_hash=? AND deleted_at IS NULL').bind(phoneHash).first<{ id: string }>()
  if (taken && taken.id !== c.get('userId')) return c.json({ error: 'phone_taken' }, 409)
  if (!(await allow(c.env, `wa:p:${phoneHash}`, 5, 600)) || !(await allow(c.env, `wa:i:${clientIp(c)}`, 20, 600))) return c.json({ error: 'too_many_requests' }, 429)
  const code = waCode(), poll = randomToken(24), id = newId(), now = Date.now()
  await c.env.DB.prepare('INSERT INTO wa_challenges (id,phone_hash,code_hash,poll_hash,expires_at,created_at,user_id) VALUES (?,?,?,?,?,?,?)')
    .bind(id, phoneHash, await hmacHex(c.env.PEPPER, `wa:${code}`), await sha256Hex(poll), now + WA_TTL, now, c.get('userId')).run()
  const text = (WA_LINK_TEXT[body?.language as keyof typeof WA_LINK_TEXT] ?? WA_LINK_TEXT.ar)(code)
  await audit(c, 'wa.link_start', c.get('userId'))
  return c.json({ challengeId: id, pollToken: poll, code, expiresIn: WA_TTL / 1000, link: `https://wa.me/${c.env.WA_BUSINESS_NUMBER}?text=${encodeURIComponent(text)}`, ...(stagingTester(c.env, phone) ? { stagingConfirm: true } : {}) })
})
authed.post('/me/phone/wa/poll', async (c) => {
  const body = await jsonBody(c)
  const id = typeof body?.challengeId === 'string' ? body.challengeId : ''
  const poll = typeof body?.pollToken === 'string' ? body.pollToken : ''
  const phone = normalizePhone(body?.phone)
  if (!isUuid(id) || !/^[A-Za-z0-9_-]{20,64}$/.test(poll) || !phone) return c.json({ error: 'invalid_request' }, 400)
  if (!(await allow(c.env, `wapoll:${clientIp(c)}`, 300, 600))) return c.json({ error: 'too_many_requests' }, 429)
  const phoneHash = await hmacHex(c.env.PEPPER, `phone:${phone}`)
  const ch = await c.env.DB.prepare('SELECT poll_hash,phone_hash,expires_at,verified_at,consumed_at,user_id,reply_code_hash,reply_expires_at FROM wa_challenges WHERE id=? AND purpose=\'customer\'').bind(id)
    .first<{ poll_hash: string; phone_hash: string; expires_at: number; verified_at: number | null; consumed_at: number | null; user_id: string | null; reply_code_hash: string | null; reply_expires_at: number | null }>()
  if (!ch || ch.user_id !== c.get('userId') || !timingSafeEqual(ch.poll_hash, await sha256Hex(poll)) || ch.phone_hash !== phoneHash) return c.json({ error: 'invalid_request' }, 400)
  if (ch.consumed_at || ch.expires_at < Date.now()) return c.json({ status: 'expired' })
  if (!ch.verified_at) return c.json({ status: 'pending' })
  // The WhatsApp message alone never links the number: whoever holds this session might have forwarded the
  // wa.me link to the number's owner. Only typing the 6-digit code replied to that number completes the link.
  return c.json({ status: ch.reply_code_hash && ch.reply_expires_at && ch.reply_expires_at > Date.now() ? 'code_required' : 'expired' })
})
authed.post('/me/phone/wa/verify-code', async (c) => {
  const body = await jsonBody(c)
  const id = typeof body?.challengeId === 'string' ? body.challengeId : ''
  const poll = typeof body?.pollToken === 'string' ? body.pollToken : ''
  const phone = normalizePhone(body?.phone)
  const code = typeof body?.code === 'string' ? body.code.trim() : ''
  if (!isUuid(id) || !/^[A-Za-z0-9_-]{20,64}$/.test(poll) || !phone || !/^\d{6}$/.test(code)) return c.json({ error: 'invalid_request' }, 400)
  if (!(await allow(c.env, `wacode:${clientIp(c)}`, 30, 600))) return c.json({ error: 'too_many_requests' }, 429)
  const phoneHash = await hmacHex(c.env.PEPPER, `phone:${phone}`)
  const ch = await c.env.DB.prepare('SELECT poll_hash,phone_hash,expires_at,verified_at,consumed_at,user_id,reply_code_hash,reply_expires_at,reply_attempts FROM wa_challenges WHERE id=? AND purpose=\'customer\'').bind(id)
    .first<{ poll_hash: string; phone_hash: string; expires_at: number; verified_at: number | null; consumed_at: number | null; user_id: string | null; reply_code_hash: string | null; reply_expires_at: number | null; reply_attempts: number }>()
  if (!ch || ch.user_id !== c.get('userId') || !timingSafeEqual(ch.poll_hash, await sha256Hex(poll)) || ch.phone_hash !== phoneHash) return c.json({ error: 'invalid_request' }, 400)
  if (!ch.verified_at || ch.consumed_at || ch.expires_at < Date.now() || !ch.reply_code_hash || !ch.reply_expires_at || ch.reply_expires_at < Date.now() || ch.reply_attempts >= MAX_OTP_ATTEMPTS)
    return c.json({ error: 'invalid_code' }, 401)
  const upd = await c.env.DB.prepare('UPDATE wa_challenges SET reply_attempts=reply_attempts+1 WHERE id=? AND reply_attempts<? AND consumed_at IS NULL').bind(id, MAX_OTP_ATTEMPTS).run()
  if (!upd.meta.changes) return c.json({ error: 'invalid_code' }, 401)
  if (!timingSafeEqual(await hmacHex(c.env.PEPPER, `wareply:${id}:${code}`), ch.reply_code_hash)) { await audit(c, 'wa.link_code_fail', c.get('userId')); return c.json({ error: 'invalid_code' }, 401) }
  const taken = await c.env.DB.prepare('SELECT id FROM users WHERE phone_hash=? AND deleted_at IS NULL').bind(phoneHash).first<{ id: string }>()
  if (taken && taken.id !== c.get('userId')) return c.json({ error: 'phone_taken' }, 409)
  const before = await c.env.DB.prepare('SELECT phone_hash FROM users WHERE id=?').bind(c.get('userId')).first<{ phone_hash: string }>()
  const used = await c.env.DB.prepare('UPDATE wa_challenges SET consumed_at=? WHERE id=? AND consumed_at IS NULL').bind(Date.now(), id).run()
  if (!used.meta.changes) return c.json({ error: 'invalid_code' }, 401)
  const updUser = await c.env.DB.prepare('UPDATE users SET phone_hash=?, phone_enc=? WHERE id=? AND NOT EXISTS (SELECT 1 FROM users WHERE phone_hash=? AND id!=? AND deleted_at IS NULL)')
    .bind(phoneHash, await sealText(c.env.DATA_KEY, 'user-phone', phone), c.get('userId'), phoneHash, c.get('userId')).run()
  if (!updUser.meta.changes) return c.json({ error: 'phone_taken' }, 409)
  // A changed number means previously trusted devices were trusted under the old number: they must type the
  // WhatsApp reply code again on their next sign-in.
  if (before && before.phone_hash !== phoneHash) await c.env.DB.prepare('DELETE FROM known_devices WHERE user_id=?').bind(c.get('userId')).run()
  await audit(c, 'wa.linked', c.get('userId'))
  return c.json({ status: 'linked' })
})

// ---------- Profile, consent, privacy rights ----------
authed.get('/me', async (c) => {
  const u = await c.env.DB.prepare('SELECT id,display_name,language,created_at,status_emails,email_enc IS NOT NULL AS has_email,email_verified_at,pending_email_enc IS NOT NULL AS has_pending,password_hash IS NOT NULL AS has_pw, phone_enc FROM users WHERE id=?').bind(c.get('userId')).first<{ phone_enc: string; has_email: number; email_verified_at: number | null; has_pending: number; has_pw: number }>()
  const ids = await c.env.DB.prepare('SELECT provider FROM user_identities WHERE user_id=?').bind(c.get('userId')).all<{ provider: string }>()
  // The customer's own registered number, so request forms fill it in. Email-only accounts hold no real number.
  const stored = u ? await openText(c.env.DATA_KEY, 'user-phone', u.phone_enc).catch(() => '') : ''
  return c.json({ user: u ? { ...u, phone_enc: undefined, phone: /^\+\d{8,15}$/.test(stored) ? stored : null, identities: ids.results.map((x) => x.provider), email_set: !!u.has_email, email_verified: !!u.email_verified_at, email_pending: !!u.has_pending, password_set: !!u.has_pw, has_email: undefined, email_verified_at: undefined, has_pending: undefined, has_pw: undefined } : u })
})
authed.patch('/me', async (c) => {
  const b = await jsonBody(c)
  const name = typeof b?.displayName === 'string' ? cleanText(b.displayName, 80) || null : null
  const lang = b?.language === 'en' || b?.language === 'ar' ? b.language : null
  const emailLang = typeof b?.language === 'string' && ['ar', 'en', 'ru', 'zh', 'fr', 'ur'].includes(b.language) ? b.language : null // app language: picks the email template
  await c.env.DB.prepare('UPDATE users SET display_name=COALESCE(?,display_name), language=COALESCE(?,language), email_lang=COALESCE(?,email_lang) WHERE id=?').bind(name, lang, emailLang, c.get('userId')).run()
  if (typeof b?.statusEmails === 'boolean') await c.env.DB.prepare('UPDATE users SET status_emails=? WHERE id=?').bind(b.statusEmails ? 1 : 0, c.get('userId')).run()
  if (b?.email !== undefined) {
    if (!validEmail(b.email)) return c.json({ error: 'invalid_email' }, 400)
    if (!(await allow(c.env, `email:${c.get('userId')}`, 5, 3600))) return c.json({ error: 'too_many_requests' }, 429)
    let pending = false
    try { pending = (await setCustomerEmail(c.env, c.get('userId'), b.email)) === 'pending' } // confirmation link to the new address; old stays active until then
    catch (e) { if (e instanceof Error && e.message === 'email_taken') return c.json({ error: 'email_taken' }, 409); throw e }
    await audit(c, pending ? 'email.change_requested' : 'email.set', c.get('userId'))
    return c.json({ ok: true, email_pending: pending })
  }
  return c.json({ ok: true })
})
/** Sets or changes the password. Changing one needs the current password, unless this session is fresh (signed in within
 *  the last 15 minutes, e.g. right after confirming the number on WhatsApp: that is how "forgot password" works). */
authed.post('/me/password', async (c) => {
  const uid = c.get('userId'), b = await jsonBody(c)
  if (!strongPassword(b?.password)) return c.json({ error: 'weak_password' }, 400)
  if (!(await allow(c.env, `pw:${uid}`, 10, 3600))) return c.json({ error: 'too_many_requests' }, 429)
  const u = await c.env.DB.prepare('SELECT password_hash FROM users WHERE id=?').bind(uid).first<{ password_hash: string | null }>()
  const s = await c.env.DB.prepare('SELECT created_at FROM sessions WHERE id=?').bind(c.get('sessionId')).first<{ created_at: number }>()
  const fresh = !!s && Date.now() - s.created_at < 15 * 60 * 1000
  if (u?.password_hash && !fresh && !(await verifyPassword(typeof b?.currentPassword === 'string' ? b.currentPassword : '', u.password_hash))) {
    return c.json({ error: 'current_password_required' }, 403)
  }
  const now = Date.now()
  await c.env.DB.batch([
    c.env.DB.prepare('UPDATE users SET password_hash=?, password_set_at=? WHERE id=?').bind(await hashPassword(b.password), now, uid),
    // a changed password signs out every other device and un-trusts them for WhatsApp sign-in (reply code again)
    ...(u?.password_hash ? [
      c.env.DB.prepare('UPDATE sessions SET revoked_at=? WHERE user_id=? AND id!=? AND revoked_at IS NULL').bind(now, uid, c.get('sessionId')),
      c.env.DB.prepare('DELETE FROM known_devices WHERE user_id=?').bind(uid),
    ] : []),
  ])
  await audit(c, u?.password_hash ? 'auth.password_change' : 'auth.password_set', uid)
  return c.json({ ok: true })
})
authed.post('/consents', async (c) => {
  const b = await jsonBody(c)
  const type = b?.type, version = b?.version
  if (!['terms', 'privacy', 'document_processing'].includes(type as string) || typeof version !== 'string' || !/^[\w.-]{1,20}$/.test(version) || typeof b?.accepted !== 'boolean') {
    return c.json({ error: 'invalid_request' }, 400)
  }
  // Idempotent: re-sending the same decision for the same version adds nothing.
  const last = await c.env.DB.prepare('SELECT version,accepted FROM consents WHERE user_id=? AND type=? ORDER BY created_at DESC, rowid DESC LIMIT 1')
    .bind(c.get('userId'), type).first<{ version: string; accepted: number }>()
  if (last && last.version === version && !!last.accepted === b.accepted) return c.json({ ok: true, unchanged: true })
  await c.env.DB.prepare('INSERT INTO consents (id,user_id,type,version,accepted,created_at) VALUES (?,?,?,?,?,?)')
    .bind(newId(), c.get('userId'), type, version, b.accepted ? 1 : 0, Date.now()).run()
  await audit(c, 'consent.record', c.get('userId'), { type, version, accepted: b.accepted })
  return c.json({ ok: true })
})

authed.get('/me/documents', async (c) => {
  const uid = c.get('userId')
  const after = c.req.query('after') ?? ''
  if (after && !isUuid(after)) return c.json({ error: 'invalid_cursor' }, 400)
  const { results } = await c.env.DB.prepare(`
    SELECT f.id, f.name, f.mime, f.size, f.kind, f.created_at
    FROM request_files f
    JOIN requests r ON r.id=f.request_id AND r.user_id=f.user_id AND r.deleted_at IS NULL
    WHERE f.user_id=? AND f.id>? AND f.deleted_at IS NULL AND f.scan_status IN ('pending','clean')
      AND (f.kind='source' OR EXISTS (
        SELECT 1 FROM deliveries d WHERE d.id=f.delivery_id AND d.request_id=f.request_id AND d.status='published'
      ))
    ORDER BY f.id LIMIT 101
  `).bind(uid, after).all<{ id: string; name: string; mime: string; size: number; kind: 'source' | 'final' | 'invoice'; created_at: number }>()
  const files = results.slice(0, 100)
  c.header('Cache-Control', 'private, no-store')
  return c.json({ files, next: results.length > files.length ? files[files.length - 1]!.id : null })
})

authed.get('/me/export', async (c) => {
  const uid = c.get('userId')
  if (!(await allow(c.env, `export:${uid}`, 3, 3600))) return c.json({ error: 'too_many_requests' }, 429)
  const q = (sql: string) => c.env.DB.prepare(sql).bind(uid).all().then((r) => r.results)
  const u = await c.env.DB.prepare('SELECT id,phone_enc,email_enc,display_name,language,created_at,email_verified_at FROM users WHERE id=?').bind(uid).first<{ phone_enc: string; email_enc: string | null }>()
  const phone = u ? await openText(c.env.DATA_KEY, 'user-phone', u.phone_enc) : null
  const email = u?.email_enc ? await openText(c.env.DATA_KEY, `user-email:${uid}`, u.email_enc).catch(() => null) : null
  await audit(c, 'privacy.export', uid)
  return c.json({
    exportedAt: Date.now(),
    user: u ? { ...u, phone_enc: undefined, email_enc: undefined, phone, email } : null,
    identities: await q('SELECT provider,created_at FROM user_identities WHERE user_id=?'),
    documents: await q('SELECT d.doc_type,d.number,d.status,d.total_fils,d.created_at FROM fin_documents d JOIN requests r ON r.id=d.request_id WHERE r.user_id=?'),
    payments: await q('SELECT p.kind,p.amount_fils,p.method,p.reference,p.status,p.created_at FROM payments p JOIN requests r ON r.id=p.request_id WHERE r.user_id=?'),
    requests: await q('SELECT id,service_id,status,data,renewal_of,created_at,updated_at FROM requests WHERE user_id=? AND deleted_at IS NULL'),
    saved_documents: await q('SELECT id,name,mime,size,created_at FROM user_documents WHERE user_id=? AND deleted_at IS NULL'),
    files: await q("SELECT id,request_id,name,mime,size,sha256,created_at FROM request_files WHERE user_id=? AND deleted_at IS NULL AND (kind='source' OR delivery_id IN (SELECT id FROM deliveries WHERE status='published'))"),
    consents: await q('SELECT type,version,accepted,created_at FROM consents WHERE user_id=?'),
    passkeys: await q('SELECT device_name,created_at,last_used_at FROM client_passkeys WHERE user_id=?'),
  })
})

authed.delete('/me', async (c) => {
  const uid = c.get('userId')
  const b = await jsonBody(c)
  if (b?.confirm !== 'DELETE') return c.json({ error: 'confirmation_required' }, 400)
  // Re-authentication: deletion is irreversible, so a live access token alone is not enough.
  // A fresh sign-in (session younger than 15 minutes, as for password change) or the account
  // password is required; accounts without a password must sign in again first.
  if (!(await allow(c.env, `delete:${uid}`, 5, 3600))) return c.json({ error: 'too_many_requests' }, 429)
  const meRow = await c.env.DB.prepare('SELECT password_hash FROM users WHERE id=?').bind(uid).first<{ password_hash: string | null }>()
  const sess = await c.env.DB.prepare('SELECT created_at FROM sessions WHERE id=?').bind(c.get('sessionId')).first<{ created_at: number }>()
  const fresh = !!sess && Date.now() - sess.created_at < 15 * 60 * 1000
  if (!fresh && !(meRow?.password_hash && typeof b?.password === 'string' && (await verifyPassword(b.password, meRow.password_hash)))) {
    await audit(c, 'privacy.delete_reauth_required', uid)
    return c.json({ error: 'reauth_required' }, 401)
  }
  const files = await c.env.DB.prepare('SELECT r2_key FROM request_files WHERE user_id=? AND deleted_at IS NULL').bind(uid).all<{ r2_key: string }>()
  for (const f of files.results) await c.env.DOCS.delete(f.r2_key)
  const saved = await c.env.DB.prepare('SELECT r2_key FROM user_documents WHERE user_id=? AND deleted_at IS NULL').bind(uid).all<{ r2_key: string }>()
  for (const f of saved.results) await c.env.DOCS.delete(f.r2_key)
  const me = await c.env.DB.prepare('SELECT phone_hash FROM users WHERE id=?').bind(uid).first<{ phone_hash: string }>()
  const now = Date.now()
  // The privacy policy promises immediate deletion except invoices/payment records the law
  // requires keeping: wipe extracted document data, notes, events and contact traces too,
  // not only the file bytes and request form data.
  await c.env.DB.batch([
    c.env.DB.prepare('UPDATE request_files SET deleted_at=?, name=?, r2_key=?, label=NULL, extracted=NULL WHERE user_id=?').bind(now, 'deleted', 'deleted', uid),
    c.env.DB.prepare("UPDATE user_documents SET deleted_at=?, name='deleted', r2_key='deleted' WHERE user_id=?").bind(now, uid),
    c.env.DB.prepare("UPDATE requests SET deleted_at=?, data='{}', staff_data='{}', company_pay_url=NULL WHERE user_id=?").bind(now, uid),
    c.env.DB.prepare('DELETE FROM request_events WHERE request_id IN (SELECT id FROM requests WHERE user_id=?)').bind(uid),
    c.env.DB.prepare('DELETE FROM missing_documents WHERE request_id IN (SELECT id FROM requests WHERE user_id=?)').bind(uid),
    c.env.DB.prepare('DELETE FROM delivery_problems WHERE request_id IN (SELECT id FROM requests WHERE user_id=?)').bind(uid),
    c.env.DB.prepare('DELETE FROM document_checks WHERE request_id IN (SELECT id FROM requests WHERE user_id=?)').bind(uid),
    c.env.DB.prepare('DELETE FROM reminders WHERE request_id IN (SELECT id FROM requests WHERE user_id=?)').bind(uid),
    c.env.DB.prepare('DELETE FROM consents WHERE user_id=?').bind(uid),
    c.env.DB.prepare('DELETE FROM email_outbox WHERE user_id=?').bind(uid),
    c.env.DB.prepare('DELETE FROM wa_challenges WHERE user_id=? OR phone_hash=?').bind(uid, me?.phone_hash ?? ''),
    c.env.DB.prepare('DELETE FROM otp_challenges WHERE phone_hash=?').bind(me?.phone_hash ?? ''),
    c.env.DB.prepare('UPDATE sessions SET revoked_at=? WHERE user_id=?').bind(now, uid),
    c.env.DB.prepare('DELETE FROM user_identities WHERE user_id=?').bind(uid),
    c.env.DB.prepare('DELETE FROM known_devices WHERE user_id=?').bind(uid),
    c.env.DB.prepare('DELETE FROM client_passkeys WHERE user_id=?').bind(uid),
    c.env.DB.prepare('DELETE FROM client_webauthn_challenges WHERE user_id=?').bind(uid),
    c.env.DB.prepare("UPDATE users SET deleted_at=?, display_name=NULL, email_enc=NULL, email_hash=NULL, password_hash=NULL, email_token_hash=NULL, pending_email_enc=NULL, pending_email_hash=NULL, pending_email_token_hash=NULL, pending_email_expires=NULL, phone_enc='deleted', phone_hash='deleted:'||id WHERE id=?").bind(now, uid),
  ])
  await audit(c, 'privacy.delete', uid)
  return c.json({ ok: true })
})

// ---------- Requests ----------
authed.get('/requests', async (c) => {
  const r = await c.env.DB.prepare('SELECT id,service_id,status,data,staff_data,renewal_of,created_at,updated_at,version,delivery_version,(SELECT MAX(delivery_version) FROM receipt_acks a WHERE a.request_id=requests.id) acknowledged_version,(SELECT MAX(acknowledged_at) FROM receipt_acks a WHERE a.request_id=requests.id) acknowledged_at FROM requests WHERE user_id=? AND deleted_at IS NULL ORDER BY updated_at DESC LIMIT 200').bind(c.get('userId')).all()
  return c.json({ requests: r.results })
})
authed.post('/requests', async (c) => {
  const b = await jsonBody(c)
  if (!isServiceId(b?.serviceId)) return c.json({ error: 'invalid_request' }, 400)
  const data = b?.data && typeof b.data === 'object' ? JSON.stringify(cleanAttribution(sanitizeData(b.data))) : '{}'
  if (data.length > 16 * 1024) return c.json({ error: 'too_large' }, 413)
  if (!applicantValid(b?.data)) return c.json({ error: 'invalid_applicant_status' }, 400)
  const renewalOf = typeof b?.renewalOf === 'string' && isUuid(b.renewalOf) ? b.renewalOf : null
  const uid = c.get('userId')
  if (renewalOf) {
    const own = await c.env.DB.prepare('SELECT 1 x FROM requests WHERE id=? AND user_id=?').bind(renewalOf, uid).first()
    if (!own) return c.json({ error: 'invalid_request' }, 400)
    // One active renewal per source request: asking again returns the existing one.
    const active = await c.env.DB.prepare("SELECT id FROM requests WHERE user_id=? AND renewal_of=? AND deleted_at IS NULL AND status NOT IN ('completed','cancelled','rejected') LIMIT 1").bind(uid, renewalOf).first<{ id: string }>()
    if (active) return c.json({ id: active.id, existing: true }, 200)
  }
  // Idempotent create: the same key replays the same request; the same key with different content is refused.
  const keyRaw = c.req.header('idempotency-key') ?? (typeof b?.clientKey === 'string' ? b.clientKey : '')
  const key = /^[A-Za-z0-9._:-]{8,80}$/.test(keyRaw) ? keyRaw : null
  const hash = await sha256Hex(`${b.serviceId}|${renewalOf ?? ''}`)
  if (key) {
    const prev = await c.env.DB.prepare('SELECT id,client_hash FROM requests WHERE user_id=? AND client_key=?').bind(uid, key).first<{ id: string; client_hash: string | null }>()
    if (prev) return prev.client_hash === hash ? c.json({ id: prev.id, replay: true }, 200) : c.json({ error: 'idempotency_conflict' }, 422)
  }
  const id = newId(), now = Date.now()
  try {
    await c.env.DB.prepare('INSERT INTO requests (id,user_id,service_id,status,data,renewal_of,created_at,updated_at,client_key,client_hash) VALUES (?,?,?,?,?,?,?,?,?,?)')
      .bind(id, uid, b.serviceId, 'draft', data, renewalOf, now, now, key, hash).run()
  } catch (e) { // lost a race with the same key: return the winner
    const prev = key ? await c.env.DB.prepare('SELECT id FROM requests WHERE user_id=? AND client_key=?').bind(uid, key).first<{ id: string }>() : null
    if (prev) return c.json({ id: prev.id, replay: true }, 200)
    throw e
  }
  // Step 31 (draft_saved) a day later, once per request; journeyMail skips it if the draft
  // was submitted in the meantime. Best effort: never blocks saving the draft.
  await enqueueJourneyEmail(c.env, id, 'draft_saved', id, now + 86400000,
    { draft_id: id, saved_date: new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dubai', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now) }).catch(() => null)
  return c.json({ id }, 201)
})

const ownRequest = (c: C, id: string) =>
  c.env.DB.prepare('SELECT id,status,version,service_id,data FROM requests WHERE id=? AND user_id=? AND deleted_at IS NULL').bind(id, c.get('userId')).first<{ id: string; status: string; version: number; service_id: string; data: string }>()

authed.get('/requests/:id', async (c) => {
  const id = c.req.param('id')
  if (!isUuid(id)) return c.json({ error: 'not_found' }, 404)
  const r = await c.env.DB.prepare('SELECT id,service_id,status,data,staff_data,renewal_of,created_at,updated_at,version,delivery_version,(SELECT MAX(delivery_version) FROM receipt_acks a WHERE a.request_id=requests.id) acknowledged_version,(SELECT MAX(acknowledged_at) FROM receipt_acks a WHERE a.request_id=requests.id) acknowledged_at FROM requests WHERE id=? AND user_id=? AND deleted_at IS NULL').bind(id, c.get('userId')).first()
  if (!r) return c.json({ error: 'not_found' }, 404)
  const files = await c.env.DB.prepare("SELECT id,name,mime,size,kind,label,created_at,doc_slot FROM request_files WHERE request_id=? AND deleted_at IS NULL AND (kind='source' OR delivery_id IN (SELECT id FROM deliveries WHERE status='published'))").bind(id).all()
  // Customers only ever see events marked visible; internal notes never leave the staff API.
  const events = await c.env.DB.prepare('SELECT id,text_ar,text_en,created_at FROM request_events WHERE request_id=? AND visible=1 ORDER BY created_at').bind(id).all()
  const missing = await c.env.DB.prepare('SELECT id,label_ar,label_en,note_ar,note_en,replacement_file_id,resolved_at FROM missing_documents WHERE request_id=? ORDER BY created_at').bind(id).all()
  const ex = await c.env.DB.prepare('SELECT user_id,assignee_id,follow_up_at,expires_at FROM requests WHERE id=?').bind(id).first<{ user_id: string; assignee_id: string | null; follow_up_at: number | null; expires_at: number | null }>()
  const w = await workFor(c.env, { id, user_id: ex!.user_id, service_id: (r as { service_id: string }).service_id, status: (r as { status: string }).status, assignee_id: ex!.assignee_id, follow_up_at: ex!.follow_up_at, expires_at: ex!.expires_at })
  const problems = (await c.env.DB.prepare('SELECT id,delivery_version,text,status,created_at,resolved_at FROM delivery_problems WHERE request_id=? ORDER BY created_at').bind(id).all()).results
  // the customer sees only where things stand and what is needed from them: never who we wait on internally, follow-up dates or notes
  return c.json({ request: r, files: files.results, events: events.results, missing: missing.results, finance: await customerFinance(c, id), work: { stage: w.customer, payment: w.payment, delivery: w.delivery }, problems })
})
authed.patch('/requests/:id', async (c) => {
  const id = c.req.param('id')
  const cur = isUuid(id) ? await ownRequest(c, id) : null
  if (!cur) return c.json({ error: 'not_found' }, 404)
  const b = await jsonBody(c)
  const data = b?.data && typeof b.data === 'object' ? JSON.stringify(cleanAttribution(sanitizeData(b.data))) : null
  if (data && data.length > 16 * 1024) return c.json({ error: 'too_large' }, 413)
  if (data && !applicantValid(b?.data)) return c.json({ error: 'invalid_applicant_status' }, 400)
  // Clients may only submit or cancel; every other status belongs to staff.
  const wanted = b?.status === 'submitted' || b?.status === 'cancelled' ? b.status : null
  if (b?.status !== undefined && !wanted) return c.json({ error: 'invalid_status' }, 400)
  // The customer's own moves are limited by where the request is: submit only from draft (a repeat is a no-op),
  // cancel only while the team has not filed it with the authority or finished it. Data edits stop once review starts.
  let status: string | null = null
  let required: string[] = []
  if (wanted === 'submitted' && cur.status === 'draft') {
    // The customer's email is essential contact information (invoices, documents, follow-up): no request is submitted without one.
    const has = await c.env.DB.prepare('SELECT 1 x FROM users WHERE id=? AND email_enc IS NOT NULL').bind(c.get('userId')).first()
    if (!has) return c.json({ error: 'email_required' }, 409)
    if (c.env.REQUIRE_VERIFIED_DOCUMENTS === '1') {
      const slots = requiredFileSlots(cur.service_id, JSON.parse(data ?? cur.data))
      if (slots === null) return c.json({ error: 'invalid_transaction' }, 400)
      if (slots.length && inspectMode(c.env) !== 'ocr-http') return c.json({ error: 'document_inspector_unavailable' }, 503)
      required = slots
    }
    status = 'submitted'
  }
  if (wanted === 'cancelled') {
    if (cur.status === 'cancelled') status = null
    else if (['draft', 'submitted', 'review', 'needs_documents'].includes(cur.status)) status = 'cancelled'
    else return c.json({ error: 'cannot_cancel', status: cur.status }, 409)
  }
  const editable = cur.status === 'draft' || cur.status === 'needs_documents'
  const newData = editable ? data : null
  if (!status && !newData) return c.json({ ok: true, applied: false, status: cur.status })
  // Conditional write: the state we checked is the state we change.
  const verifiedSlot = " AND EXISTS (SELECT 1 FROM request_files f WHERE f.request_id=requests.id AND f.doc_slot=? AND f.kind='source' AND f.deleted_at IS NULL AND f.scan_status='clean' AND f.scan_engine='clamav' AND f.match_status='match')"
  const r = await c.env.DB.prepare('UPDATE requests SET data=COALESCE(?,data), status=COALESCE(?,status), version=version+1, updated_at=? WHERE id=? AND user_id=? AND status=? AND version=? AND deleted_at IS NULL' + verifiedSlot.repeat(required.length))
    .bind(newData, status, Date.now(), id, c.get('userId'), cur.status, cur.version, ...required).run()
  if (!r.meta.changes) {
    if (required.length) {
      const queued = await c.env.DB.prepare(`UPDATE requests SET document_review_requested_at=?
        WHERE id=? AND user_id=? AND status='draft' AND version=? AND deleted_at IS NULL AND document_review_requested_at IS NULL
          AND EXISTS (SELECT 1 FROM request_files f WHERE f.request_id=requests.id AND f.kind='source'
            AND f.deleted_at IS NULL AND f.scan_status='clean' AND f.scan_engine='clamav' AND f.match_status='review')`)
        .bind(Date.now(), id, c.get('userId'), cur.version).run()
      if (queued.meta.changes) {
        await c.env.DB.prepare("INSERT INTO request_events (id,request_id,actor,kind,text_ar,text_en,visible,created_at) VALUES (?,?,'system','note',?,?,1,?)")
          .bind(newId(), id, 'المستندات بانتظار المراجعة. لم تُستلم المعاملة بعد.', 'Documents are pending review. The transaction has not been accepted yet.', Date.now()).run()
      }
      return c.json({ error: 'documents_not_verified', required }, 409)
    }
    return c.json({ error: 'conflict' }, 409)
  }
  if (status) {
    const [ar, en] = status === 'submitted' ? ['تم إرسال الطلب', 'Request submitted'] : ['أُلغي الطلب', 'Request cancelled']
    await c.env.DB.prepare("INSERT INTO request_events (id,request_id,actor,kind,text_ar,text_en,visible,created_at) VALUES (?,?,'customer','status',?,?,1,?)").bind(newId(), id, ar, en, Date.now()).run()
    await recordTransition(c.env, { requestId: id, from: cur.status, to: status, actor: { kind: 'customer', id: c.get('userId') }, reason: typeof b?.reason === 'string' ? b.reason.trim().slice(0, 300) : null }).catch(() => null)
    if (status === 'submitted') {
      // Fixed-price transaction: the Company fee is invoiced now and paid in advance; work starts once it is paid.
      const row = await c.env.DB.prepare('SELECT service_id,data FROM requests WHERE id=?').bind(id).first<{ service_id: string; data: string }>()
      let d: any = {}; try { d = JSON.parse(row?.data ?? '{}') } catch { /* */ }
      const fee = row ? fixedFee(row.service_id, d.actionId, d.pricing) : undefined
      if (fee) await invoiceFixedFee(c.env, { requestId: id, userId: c.get('userId'), feeFils: fee, title: d.title ?? null, now: Date.now() })
    }
  }
  return c.json({ ok: true, applied: true, status: status ?? cur.status })
})
// The customer reports a problem with a published delivery; it opens a tracked case for the team (no status is deleted or rewritten).
authed.post('/requests/:id/problems', async (c) => {
  const id = c.req.param('id'), uid = c.get('userId')
  const r = isUuid(id) ? await c.env.DB.prepare('SELECT delivery_version FROM requests WHERE id=? AND user_id=? AND deleted_at IS NULL').bind(id, uid).first<{ delivery_version: number }>() : null
  if (!r) return c.json({ error: 'not_found' }, 404)
  const b = await jsonBody(c)
  const text = typeof b?.text === 'string' ? b.text.trim().slice(0, 500) : ''
  if (text.length < 5) return c.json({ error: 'invalid_request' }, 400)
  if (!r.delivery_version) return c.json({ error: 'nothing_delivered' }, 409)
  if (!(await allow(c.env, `problem:${uid}`, 10, 3600))) return c.json({ error: 'too_many_requests' }, 429)
  const open = await c.env.DB.prepare("SELECT id FROM delivery_problems WHERE request_id=? AND status='open' AND delivery_version=?").bind(id, r.delivery_version).first<{ id: string }>()
  if (open) return c.json({ id: open.id, duplicate: true })
  const pid = newId()
  await c.env.DB.batch([
    c.env.DB.prepare('INSERT INTO delivery_problems (id,request_id,delivery_version,text,created_at) VALUES (?,?,?,?,?)').bind(pid, id, r.delivery_version, text, Date.now()),
    c.env.DB.prepare("INSERT INTO request_events (id,request_id,actor,kind,text_ar,text_en,visible,created_at) VALUES (?,?,'customer','status',?,?,1,?)").bind(newId(), id, 'أبلغ العميل عن مشكلة في التسليم', 'The customer reported a delivery problem', Date.now()),
    c.env.DB.prepare('UPDATE requests SET follow_up_at=?, version=version+1, updated_at=? WHERE id=?').bind(Date.now() + 86400000, Date.now(), id),
  ])
  await audit(c, 'delivery.problem', uid, { requestId: id, problemId: pid })
  await enqueueJourneyEmail(c.env, id, 'inquiry_received', `${id}:problem:${pid}`).catch(() => null) // 26
  return c.json({ id: pid }, 201)
})

authed.delete('/requests/:id', async (c) => {
  const id = c.req.param('id')
  const r = isUuid(id) ? await ownRequest(c, id) : null
  if (!r) return c.json({ error: 'not_found' }, 404)
  if (r.status !== 'draft') return c.json({ error: 'only_drafts_deletable' }, 409)
  const files = await c.env.DB.prepare('SELECT r2_key FROM request_files WHERE request_id=? AND deleted_at IS NULL').bind(id).all<{ r2_key: string }>()
  for (const f of files.results) await c.env.DOCS.delete(f.r2_key)
  await c.env.DB.batch([
    c.env.DB.prepare('UPDATE request_files SET deleted_at=?, r2_key=? WHERE request_id=?').bind(Date.now(), 'deleted', id),
    c.env.DB.prepare("UPDATE requests SET deleted_at=?, data='{}' WHERE id=?").bind(Date.now(), id),
  ])
  return c.json({ ok: true })
})

/** What a customer may see of the money side: issued quotes, the active invoice, their payments and documents. Never drafts or staff identities. */
async function customerFinance(c: C, requestId: string) {
  const quotes = (await listQuoteVersions(c.env, requestId, false)).map(q => ({ tax: taxSnap(q), id: q.id, version: q.version, status: q.status, number: q.number, document_id: q.quote_document_id, total_fils: q.total_fils, gov_fils: q.gov_fils, issued_at: q.issued_at, accepted_at: q.accepted_at, declined_at: q.declined_at, decline_reason: q.decline_reason, items: q.items }))
  const payments = await c.env.DB.prepare('SELECT id,kind,amount_fils,method,status,created_at,decided_at,decision_note,receipt_id FROM payments WHERE request_id=? ORDER BY created_at').bind(requestId).all()
  const documents = await c.env.DB.prepare('SELECT id,doc_type,number,status,total_fils,created_at FROM fin_documents WHERE request_id=? ORDER BY created_at').bind(requestId).all()
  const authority = await c.env.DB.prepare('SELECT id,amount_fils,reference,status,created_at,note FROM authority_payments WHERE request_id=? ORDER BY created_at').bind(requestId).all()
  const pending = quotes.find((q) => q.status === 'issued') ?? null // the quote waiting for the customer's approval, if any
  const stages = await c.env.DB.prepare("SELECT id,label_ar,label_en,amount_fils,pay_url,status,reference,note,created_at,reported_at,decided_at FROM gov_payments WHERE request_id=? AND status!='cancelled' ORDER BY created_at").bind(requestId).all()
  const payUrl = await c.env.DB.prepare('SELECT company_pay_url u FROM requests WHERE id=?').bind(requestId).first<{ u: string | null }>()
  const bank = c.env.COMPANY_IBAN ? { name: c.env.COMPANY_BANK_NAME ?? null, accountName: c.env.COMPANY_ACCOUNT_NAME ?? null, iban: c.env.COMPANY_IBAN } : null
  return { govStages: stages.results, companyPay: { url: payUrl?.u ?? null, bank },
    quotes, pendingQuote: pending, payments: payments.results, documents: documents.results, totals: await totalsFor(c.env, requestId), gov: await govFor(c.env, requestId), authorityPayments: authority.results,
    credit: await creditFor(c.env, (await c.env.DB.prepare('SELECT user_id FROM requests WHERE id=?').bind(requestId).first<{ user_id: string }>())?.user_id ?? ''),
    refundRequests: (await c.env.DB.prepare("SELECT id,amount_fils,resolution,status,requested_at,executed_at FROM refund_requests WHERE request_id=? ORDER BY requested_at").bind(requestId).all()).results, test: true }
}

// The customer approves the quote they were shown (exact version). This is what issues the invoice: nothing is invoiced without it.
authed.post('/requests/:id/quotes/:qid/accept', async (c) => {
  const id = c.req.param('id'), qid = c.req.param('qid'), uid = c.get('userId')
  if (!isUuid(id) || !isUuid(qid)) return c.json({ error: 'not_found' }, 404)
  const b = await jsonBody(c)
  const res = await acceptQuote(c.env, { requestId: id, quoteId: qid, version: b?.version, userId: uid, now: Date.now() })
  if (!res.ok) return c.json({ error: res.error }, res.error === 'not_found' ? 404 : 409)
  if (!res.replay) await audit(c, 'finance.quote_accepted', uid, { requestId: id, quoteId: qid, invoiceId: res.invoiceId })
  const n = await c.env.DB.prepare('SELECT number FROM fin_documents WHERE id=?').bind(res.invoiceId).first<{ number: string }>()
  return c.json({ ok: true, invoiceId: res.invoiceId, documentId: res.invoiceId, number: n?.number ?? null, replay: res.replay }, res.replay ? 200 : 201)
})
authed.post('/requests/:id/quotes/:qid/decline', async (c) => {
  const id = c.req.param('id'), qid = c.req.param('qid'), uid = c.get('userId')
  if (!isUuid(id) || !isUuid(qid)) return c.json({ error: 'not_found' }, 404)
  const b = await jsonBody(c)
  const reason = typeof b?.reason === 'string' ? b.reason.trim().slice(0, 300) || null : null
  const res = await declineQuote(c.env, { requestId: id, quoteId: qid, userId: uid, reason, now: Date.now() })
  if (!res.ok) return c.json({ error: res.error }, res.error === 'not_found' ? 404 : 409)
  if (!res.replay) await audit(c, 'finance.quote_declined', uid, { requestId: id, quoteId: qid })
  return c.json({ ok: true, replay: res.replay })
})

// The customer reports a manual payment with proof. It stays "pending verification" until an authorised staff member approves it.
authed.post('/requests/:id/payments', async (c) => {
  const id = c.req.param('id'), uid = c.get('userId')
  if (!isUuid(id) || !(await ownRequest(c, id))) return c.json({ error: 'not_found' }, 404)
  const b = await jsonBody(c)
  const key = c.req.header('idempotency-key') ?? (typeof b?.clientKey === 'string' ? b.clientKey : '')
  const reference = typeof b?.reference === 'string' && /^[A-Za-z0-9 ._/-]{4,60}$/.test(b.reference.trim()) ? b.reference.trim() : null
  const proof = typeof b?.proofFileId === 'string' && isUuid(b.proofFileId) ? b.proofFileId : null
  if (!/^[A-Za-z0-9._:-]{8,80}$/.test(key) || !isFils(b?.amountFils) || !reference || !proof || b?.method !== 'bank_transfer') return c.json({ error: 'invalid_request' }, 400)
  const file = await c.env.DB.prepare("SELECT 1 x FROM request_files WHERE id=? AND user_id=? AND request_id=? AND kind='source' AND deleted_at IS NULL AND scan_status IN ('pending','clean')").bind(proof, uid, id).first()
  if (!file) return c.json({ error: 'invalid_proof' }, 400)
  const prev = await c.env.DB.prepare('SELECT id,amount_fils,reference FROM payments WHERE request_id=? AND client_key=?').bind(id, key).first<{ id: string; amount_fils: number; reference: string | null }>()
  if (prev) return prev.amount_fils === b.amountFils && prev.reference === reference ? c.json({ id: prev.id, status: 'pending_verification', replay: true }) : c.json({ error: 'idempotency_conflict' }, 422)
  const t = await totalsFor(c.env, id)
  if (!t.invoice) return c.json({ error: 'no_invoice' }, 409)
  const pid = newId()
  const res = await insertPayment(c.env, { id: pid, requestId: id, invoiceId: t.invoice.id, amount: b.amountFils, method: 'bank_transfer', reference, proofFileId: proof, clientKey: key, byKind: 'customer', by: uid, now: Date.now() })
  if (!res.ok) return c.json({ error: res.error }, 409)
  await c.env.DB.prepare("INSERT INTO request_events (id,request_id,actor,kind,text_ar,text_en,visible,created_at) VALUES (?,?,'customer','status',?,?,1,?)").bind(newId(), id, 'أرسل العميل إثبات دفع بانتظار التحقق', 'Customer submitted payment proof, awaiting verification', Date.now()).run()
  await audit(c, 'finance.payment_submitted', uid, { requestId: id, paymentId: pid })
  return c.json({ id: pid, status: 'pending_verification' }, 201)
})

// The customer reports that THEY paid the government fees directly to the authority (official receipt/payment number, optional proof).
authed.post('/requests/:id/authority-payments', async (c) => {
  const id = c.req.param('id'), uid = c.get('userId')
  if (!isUuid(id) || !(await ownRequest(c, id))) return c.json({ error: 'not_found' }, 404)
  const b = await jsonBody(c)
  const key = c.req.header('idempotency-key') ?? (typeof b?.clientKey === 'string' ? b.clientKey : '')
  const reference = typeof b?.reference === 'string' && /^[A-Za-z0-9 ._/-]{4,60}$/.test(b.reference.trim()) ? b.reference.trim() : null
  const proof = typeof b?.proofFileId === 'string' && isUuid(b.proofFileId) ? b.proofFileId : null
  if (!/^[A-Za-z0-9._:-]{8,80}$/.test(key) || !isFils(b?.amountFils) || !reference) return c.json({ error: 'invalid_request' }, 400)
  if (proof) {
    const f = await c.env.DB.prepare("SELECT 1 x FROM request_files WHERE id=? AND user_id=? AND request_id=? AND kind='source' AND deleted_at IS NULL AND scan_status IN ('pending','clean')").bind(proof, uid, id).first()
    if (!f) return c.json({ error: 'invalid_proof' }, 400)
  }
  const prev = await c.env.DB.prepare('SELECT id,amount_fils,reference FROM authority_payments WHERE request_id=? AND client_key=?').bind(id, key).first<{ id: string; amount_fils: number; reference: string }>()
  if (prev) return prev.amount_fils === b.amountFils && prev.reference === reference ? c.json({ id: prev.id, status: 'reported', replay: true }) : c.json({ error: 'idempotency_conflict' }, 422)
  const g = await govFor(c.env, id)
  if (!g.quoteId || g.total <= 0) return c.json({ error: 'no_government_fees' }, 409)
  const pid = newId()
  const res = await insertAuthorityPayment(c.env, { id: pid, requestId: id, quoteId: g.quoteId, amount: b.amountFils, reference, proofFileId: proof, clientKey: key, byKind: 'customer', by: uid, now: Date.now() })
  if (!res.ok) return c.json({ error: res.error }, 409)
  await c.env.DB.prepare("INSERT INTO request_events (id,request_id,actor,kind,text_ar,text_en,visible,created_at) VALUES (?,?,'customer','status',?,?,1,?)").bind(newId(), id, 'أبلغ العميل عن دفع الرسوم الحكومية للجهة، بانتظار التحقق', 'Customer reported paying the government fees to the authority, awaiting verification', Date.now()).run()
  await enqueueGovReceiptEmail(c.env, { requestId: id, kind: 'gov_receipt_verifying', source: 'authority', paymentId: pid, amountFils: b.amountFils }).catch(() => null) // 35: customer reported/uploaded; staff still verify
  await audit(c, 'finance.authority_reported', uid, { requestId: id, paymentId: pid })
  return c.json({ id: pid, status: 'reported' }, 201)
})

// The customer paid one government stage at the authority and attaches its receipt (PDF/JPG uploaded as payment-proof).
authed.post('/requests/:id/gov-payments/:pid/receipt', async (c) => {
  const id = c.req.param('id'), pid = c.req.param('pid'), uid = c.get('userId')
  if (!isUuid(id) || !isUuid(pid) || !(await ownRequest(c, id))) return c.json({ error: 'not_found' }, 404)
  const b = await jsonBody(c)
  const proof = typeof b?.proofFileId === 'string' && isUuid(b.proofFileId) ? b.proofFileId : null
  const reference = typeof b?.reference === 'string' && b.reference.trim() ? (/^[A-Za-z0-9 ._/-]{3,60}$/.test(b.reference.trim()) ? b.reference.trim() : undefined) : null
  if (!proof || reference === undefined) return c.json({ error: 'invalid_request' }, 400)
  const f = await c.env.DB.prepare("SELECT 1 x FROM request_files WHERE id=? AND user_id=? AND request_id=? AND kind='source' AND deleted_at IS NULL AND scan_status IN ('pending','clean')").bind(proof, uid, id).first()
  if (!f) return c.json({ error: 'invalid_proof' }, 400)
  // A stage that is due, or whose receipt was refused, takes a (new) receipt; a reported or verified one does not change.
  const reportedAt = Date.now()
  const u = await c.env.DB.prepare("UPDATE gov_payments SET status='reported', proof_file_id=?, reference=?, reported_at=?, note=NULL WHERE id=? AND request_id=? AND status IN ('due','rejected')").bind(proof, reference, reportedAt, pid, id).run()
  if (!u.meta.changes) {
    const cur = await c.env.DB.prepare('SELECT status,proof_file_id FROM gov_payments WHERE id=? AND request_id=?').bind(pid, id).first<{ status: string; proof_file_id: string | null }>()
    if (!cur) return c.json({ error: 'not_found' }, 404)
    return cur.status === 'reported' && cur.proof_file_id === proof ? c.json({ status: 'reported', replay: true }) : c.json({ error: 'not_due', status: cur.status }, 409)
  }
  await c.env.DB.prepare("INSERT INTO request_events (id,request_id,actor,kind,text_ar,text_en,visible,created_at) VALUES (?,?,'customer','status',?,?,1,?)").bind(newId(), id, 'أرفق العميل إيصال دفع رسوم حكومية بانتظار التحقق', 'The customer attached a government fee receipt for verification', Date.now()).run()
  const stage = await c.env.DB.prepare('SELECT amount_fils,label_ar,label_en FROM gov_payments WHERE id=? AND request_id=?').bind(pid, id).first<{ amount_fils: number; label_ar: string; label_en: string }>()
  if (stage) await enqueueGovReceiptEmail(c.env, { requestId: id, kind: 'gov_receipt_verifying', source: 'stage', paymentId: pid, amountFils: stage.amount_fils, stageNameAr: stage.label_ar, stageNameEn: stage.label_en, eventKey: String(reportedAt) }).catch(() => null) // 35 on each fresh upload
  await audit(c, 'finance.gov_stage_reported', uid, { requestId: id, stageId: pid })
  return c.json({ status: 'reported' }, 201)
})

authed.get('/documents/:docId', async (c) => {
  const did = c.req.param('docId')
  const d = isUuid(did) ? await c.env.DB.prepare('SELECT d.doc_type,d.number,d.status,d.void_reason,d.created_at,d.total_fils,d.snapshot FROM fin_documents d JOIN requests r ON r.id=d.request_id WHERE d.id=? AND r.user_id=? AND r.deleted_at IS NULL').bind(did, c.get('userId')).first<DocRow>() : null
  if (!d) return c.json({ error: 'not_found' }, 404)
  return new Response(renderDocument(c.env, d), { headers: { 'content-type': 'text/html; charset=utf-8', 'content-security-policy': "default-src 'none'; img-src data:; style-src 'unsafe-inline'; frame-ancestors 'none'", 'x-frame-options': 'DENY', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } })
})

// Receipt acknowledgement: a recorded command for one delivery version. Viewing or downloading never acknowledges.
authed.post('/requests/:id/acknowledgments', async (c) => {
  const id = c.req.param('id'), uid = c.get('userId')
  if (!isUuid(id)) return c.json({ error: 'not_found' }, 404)
  const b = await jsonBody(c)
  const r = await c.env.DB.prepare('SELECT status,delivery_version FROM requests WHERE id=? AND user_id=? AND deleted_at IS NULL').bind(id, uid).first<{ status: string; delivery_version: number }>()
  if (!r) return c.json({ error: 'not_found' }, 404)
  if (r.status !== 'completed' || r.delivery_version < 1) return c.json({ error: 'nothing_to_acknowledge' }, 409)
  if (b?.deliveryVersion !== r.delivery_version) return c.json({ error: 'stale_delivery', current: r.delivery_version }, 409) // a newer delivery needs its own confirmation
  const now = Date.now()
  const ins = await c.env.DB.prepare('INSERT OR IGNORE INTO receipt_acks (id,request_id,user_id,delivery_version,acknowledged_at) VALUES (?,?,?,?,?)').bind(newId(), id, uid, r.delivery_version, now).run()
  const row = await c.env.DB.prepare('SELECT acknowledged_at FROM receipt_acks WHERE request_id=? AND delivery_version=?').bind(id, r.delivery_version).first<{ acknowledged_at: number }>()
  if (ins.meta.changes) {
    await c.env.DB.prepare("INSERT INTO request_events (id,request_id,actor,kind,text_ar,text_en,visible,created_at) VALUES (?,?,'customer','status',?,?,1,?)").bind(newId(), id, 'أكد العميل استلام الملفات', 'Customer confirmed receipt of the files', now).run()
    await audit(c, 'delivery.ack', uid, { requestId: id, version: r.delivery_version })
    // Steps 33/34: follow-up 3 days after the customer confirms receipt, thank-you at 6 days
    // (once per request; skipped if the request is reopened). Best effort.
    await enqueueJourneyEmail(c.env, id, 'followup_completed', id, now + 3 * 86400000).catch(() => null)
    await enqueueJourneyEmail(c.env, id, 'thank_you', id, now + 6 * 86400000).catch(() => null)
  }
  return c.json({ ok: true, deliveryVersion: r.delivery_version, acknowledgedAt: row?.acknowledged_at ?? now, duplicate: !ins.meta.changes })
})

// ---------- Files (encrypted before they reach storage) ----------
/** Wake the scanner/inspect service when a signed-in customer opens "start transaction" (بدء معاملة),
 *  so its cold start overlaps filling the form. Authenticated (authed router), rate-limited per user
 *  and per IP, sends no file and returns no scanner detail — just { ok: true }. */
authed.post('/files/warm', async (c) => {
  const uid = c.get('userId')
  if (!(await allow(c.env, `fwarm:${uid}`, 12, 3600)) || !(await allow(c.env, `fwarm:i:${clientIp(c)}`, 60, 3600))) {
    return c.json({ error: 'too_many_requests' }, 429)
  }
  await wakeScanner(c.env) // result intentionally not exposed
  return c.json({ ok: true }, 202)
})
/** Instant check when the customer picks a file: is it the document this slot asks for? Nothing is stored. The same rule decides again at upload. */
authed.put('/files/check', async (c) => {
  const uid = c.get('userId'), slot = c.req.header('x-doc-slot') ?? ''
  if (!/^[a-z0-9-]{1,40}$/.test(slot)) return c.json({ error: 'invalid_slot' }, 400)
  if (!(await allow(c.env, `fcheck:${uid}`, 60, 3600))) return c.json({ error: 'too_many_requests' }, 429)
  const bytes = await readBodyCapped(c, MAX_FILE_BYTES)
  if (!bytes || bytes.length === 0) return c.json({ error: 'too_large' }, 413)
  const kind = sniffFile(bytes)
  if (!kind) return c.json({ error: 'unsupported_type' }, 415)
  if (slot === 'payment-proof' || !SLOT_TYPES[slot]) return c.json({ check: 'not_checked' })
  const verdict = decide(slot, await readDocumentText(c.env, bytes, kind.mime), kind.mime.startsWith('image/'))
  const want = slotLabel(slot) ?? TYPE_LABEL[SLOT_TYPES[slot]![0]!]
  const a = want?.ar ?? 'المستند المطلوب', e = want?.en ?? 'the requested document'
  if (verdict.status === 'unrecognised') return c.json({ error: 'wrong_document', expected: want, detected: null,
    message: { ar: `لم نتعرّف على ${a} في هذا الملف. ارفع صورة واضحة لـ${a} نفسه.`, en: `We could not recognise ${e} in this file. Upload a clear copy of it.` } }, 422)
  if (verdict.status === 'mismatch') return c.json({ error: 'wrong_document', expected: want, detected: TYPE_LABEL[verdict.detected],
    message: { ar: `هذا الملف لا يبدو ${a}. ارفع ${a} نفسه.`, en: `This file does not look like ${e}. Please upload ${e} itself.` } }, 422)
  // A review must say why, exactly as the upload answer does: 'inspector_unavailable' (scanner/OCR
  // down, e.g. stale ClamAV signatures) is not the same as an unreadable file, and collapsing both
  // into a bare 'review' masked a scanner outage as if the document itself were merely unclear.
  // Review is never a match: the file is kept for a person, and wrong_document is only for a file
  // that was actually read and showed another document, or no sign of the requested one.
  return c.json({ check: verdict.status === 'match' ? 'match' : verdict.status === 'not_checked' ? 'not_checked' : 'review',
    ...(verdict.status === 'review' ? { reason: verdict.reason } : {}) })
})
authed.put('/requests/:id/files', async (c) => {
  const id = c.req.param('id'), uid = c.get('userId')
  const owned = isUuid(id) ? await c.env.DB.prepare('SELECT id,status,service_id,data FROM requests WHERE id=? AND user_id=? AND deleted_at IS NULL').bind(id, uid).first<{ id: string; status: string; service_id: string; data: string }>() : null
  if (!owned) return c.json({ error: 'not_found' }, 404)
  if (!(await allow(c.env, `upload:${uid}`, 40, 3600))) return c.json({ error: 'too_many_requests' }, 429)
  if (Number(c.req.header('content-length') ?? '0') > MAX_FILE_BYTES) return c.json({ error: 'too_large' }, 413)
  // Which document this file is for. A replacement takes its type from the staff request (never from the client);
  // a first upload names its slot (x-doc-slot), which must be one of the documents this request's service asks for.
  const missingId = c.req.query('missingId')
  let slot: string | null = null
  if (missingId !== undefined) {
    const m = isUuid(missingId) ? await c.env.DB.prepare('SELECT label_ar,label_en,doc_slot,resolved_at FROM missing_documents WHERE id=? AND request_id=?').bind(missingId, id).first<{ label_ar: string; label_en: string; doc_slot: string | null; resolved_at: number | null }>() : null
    // Another request's slot, or a made-up id: nothing is stored. An answered one is allowed only as a network retry of the same file (replay below).
    const retry = m?.resolved_at != null && !!c.req.header('x-client-key') && !!(await c.env.DB.prepare('SELECT 1 FROM request_files WHERE request_id=? AND client_key=?').bind(id, c.req.header('x-client-key')).first())
    if (!m || (m.resolved_at != null && !retry)) return c.json({ error: 'missing_not_found' }, 404)
    slot = m.doc_slot ?? slotFromLabel(m.label_ar, m.label_en)
  } else {
    const raw = c.req.header('x-doc-slot')
    if (raw !== undefined) {
      let actionId: unknown
      try { actionId = (JSON.parse(owned.data) as { actionId?: unknown }).actionId } catch { actionId = undefined }
      // payment-proof: a receipt for a payment the customer reports; valid on any request, not a typed document.
      if (raw !== 'payment-proof' && (!/^[a-z0-9-]{1,40}$/.test(raw) || !slotAllowed(owned.service_id, actionId, raw))) return c.json({ error: 'invalid_slot' }, 400)
      slot = raw
    }
  }
  const bytes = await readBodyCapped(c, MAX_FILE_BYTES)
  if (!bytes || bytes.length === 0) return c.json({ error: 'too_large' }, 413)
  if (uploadsBlocked(c.env)) return c.json({ error: 'scanner_unavailable' }, 503) // production without a real scanner: nothing unscanned is ever stored
  const kind = sniffFile(bytes) // trust the bytes, never the client-declared type
  if (!kind) return c.json({ error: 'unsupported_type' }, 415)
  const name = safeFileName(decodeHeader(c.req.header('x-file-name')), kind.ext) // decoded before anything is stored
  // Idempotent retry: the same client key on this request returns the file already stored (same bytes) instead of a second copy.
  const ckRaw = c.req.header('x-client-key') ?? ''
  const clientKey = /^[A-Za-z0-9._:-]{8,80}$/.test(ckRaw) ? ckRaw : null
  const digest = await sha256Hex(bytes)
  if (clientKey) {
    const prev = await c.env.DB.prepare('SELECT id,name,mime,size,sha256 FROM request_files WHERE request_id=? AND client_key=? AND deleted_at IS NULL').bind(id, clientKey).first<{ id: string; name: string; mime: string; size: number; sha256: string }>()
    if (prev) return prev.sha256 === digest ? c.json({ id: prev.id, name: prev.name, mime: prev.mime, size: prev.size, replay: true }, 200) : c.json({ error: 'idempotency_conflict' }, 422)
  }
  const scan = await scanBytes(c.env, bytes)
  if (scan.status === 'infected') { await audit(c, 'file.rejected_infected', uid); return c.json({ error: 'infected' }, 422) }
  // Content check: is this the document the slot asks for? (The text is read in memory only and never stored or logged.)
  // A staff request whose document type has no content rule (a certificate, a letter…) is generic, like a generic slot.
  const text = slot && SLOT_TYPES[slot] ? await readDocumentText(c.env, bytes, kind.mime) : null
  const verdict = missingId !== undefined && !slot ? { status: 'not_checked' as const }
    : decide(slot, text, kind.mime.startsWith('image/'))
  if (verdict.status === 'unrecognised') {
    await audit(c, 'file.rejected_unrecognised', uid, { requestId: id, slot })
    const want = slot ? (slotLabel(slot) ?? TYPE_LABEL[SLOT_TYPES[slot]![0]!]) : null
    return c.json({ error: 'wrong_document', expected: want, detected: null,
      message: { ar: `لم نتعرّف على ${want?.ar ?? 'المستند المطلوب'} في هذا الملف. ارفع صورة واضحة لـ${want?.ar ?? 'المستند المطلوب'} نفسه.`, en: `We could not recognise the ${want?.en ?? 'requested document'} in this file. Upload a clear copy of the ${want?.en ?? 'requested document'} itself.` } }, 422)
  }
  if (verdict.status === 'mismatch') {
    await audit(c, 'file.rejected_wrong_document', uid, { requestId: id, slot, detected: verdict.detected })
    const want = slot ? (slotLabel(slot) ?? TYPE_LABEL[SLOT_TYPES[slot]![0]!]) : null
    return c.json({ error: 'wrong_document', expected: want, detected: TYPE_LABEL[verdict.detected],
      message: { ar: `هذا الملف لا يبدو ${want?.ar ?? 'المستند المطلوب'}. ارفع ${want?.ar ?? 'المستند المطلوب'} نفسه.`, en: `This file does not look like the ${want?.en ?? 'requested document'}. Please upload the ${want?.en ?? 'requested document'} itself.` } }, 422)
  }
  const strictIntake = c.env.REQUIRE_VERIFIED_DOCUMENTS === '1'
  const expiry = strictIntake && verdict.status === 'match' ? documentExpiry(verdict.type, text) : 'not_applicable'
  if (expiry === 'expired') return c.json({ error: 'expired_document', message: {
    ar: 'انتهت صلاحية المستند. أرفق نسخة سارية.',
    en: 'This document has expired. Attach a valid copy.',
  } }, 422)
  const manualCheck = strictIntake && slot && slot !== 'payment-proof' && verdict.status === 'not_checked'
  const matchStatus = manualCheck || expiry === 'review' ? 'review' : verdict.status === 'match' ? 'match' : verdict.status === 'not_checked' ? 'not_checked' : 'review'
  const matchReason = expiry === 'review' ? 'expiry_not_confirmed' : verdict.status === 'review' ? verdict.reason : null
  const count = await c.env.DB.prepare('SELECT COUNT(*) n FROM request_files WHERE request_id=? AND deleted_at IS NULL').bind(id).first<{ n: number }>()
  if ((count?.n ?? 0) >= MAX_FILES_PER_REQUEST) return c.json({ error: 'too_many_files' }, 409)
  const fileId = newId(), key = `u/${uid}/${fileId}`
  await c.env.DOCS.put(key, await seal(c.env.DATA_KEY, `file:${uid}:${fileId}`, bytes), { httpMetadata: { contentType: 'application/octet-stream' } })
  try {
    const inserted = await c.env.DB.prepare('INSERT INTO request_files (id,request_id,user_id,r2_key,name,mime,size,sha256,created_at,scan_status,scan_engine,scanned_at,client_key,doc_slot,match_status,match_reason,missing_id) SELECT ?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM request_files WHERE request_id=? AND deleted_at IS NULL) < ? AND EXISTS (SELECT 1 FROM requests WHERE id=? AND user_id=? AND deleted_at IS NULL)')
      .bind(fileId, id, uid, key, name, kind.mime, bytes.length, digest, Date.now(), scan.status, scan.engine, scan.status === 'pending' ? null : Date.now(), clientKey, slot, matchStatus, matchReason, missingId ?? null, id, MAX_FILES_PER_REQUEST, id, uid).run()
    if (!inserted.meta.changes) {
      await c.env.DOCS.delete(key)
      return c.json({ error: 'too_many_files' }, 409)
    }
  } catch (e) { // two retries raced: the other one stored it; drop our copy and answer with theirs
    await c.env.DOCS.delete(key)
    const won = clientKey ? await c.env.DB.prepare('SELECT id,name,mime,size,sha256 FROM request_files WHERE request_id=? AND client_key=?').bind(id, clientKey).first<{ id: string; name: string; mime: string; size: number; sha256: string }>() : null
    if (won && won.sha256 === digest) return c.json({ id: won.id, name: won.name, mime: won.mime, size: won.size, replay: true }, 200)
    throw e
  }
  // A replacement completes the staff request only when it matched (or its slot is generic); unsure files wait for a person.
  if (missingId && isUuid(missingId) && matchStatus !== 'review') await completeMissing(c.env, id, missingId, fileId, { kind: 'customer', id: uid })
  await audit(c, 'file.upload', uid, { fileId, slot, check: matchStatus })
  return c.json({ id: fileId, name, mime: kind.mime, size: bytes.length, check: matchStatus, ...(matchReason ? { reason: matchReason,
    message: { ar: 'لم نتمكن من التأكد من المستند. سيراجعه فريقنا، وقد نطلب نسخة أوضح.', en: 'We could not confirm this document. Our team will review it and may ask for a clearer copy.' } } : {}) }, 201)
})
// Saved documents: the customer's own library. Only a file the scanner has cleared is ever stored.
const MAX_VAULT_FILES = 30
authed.get('/me/vault', async (c) => {
  const rows = await c.env.DB.prepare('SELECT id,name,mime,size,created_at FROM user_documents WHERE user_id=? AND deleted_at IS NULL ORDER BY created_at DESC').bind(c.get('userId')).all()
  return c.json({ files: rows.results })
})
authed.put('/me/vault', async (c) => {
  const uid = c.get('userId')
  if (!(await allow(c.env, `upload:${uid}`, 40, 3600))) return c.json({ error: 'too_many_requests' }, 429)
  if (Number(c.req.header('content-length') ?? '0') > MAX_FILE_BYTES) return c.json({ error: 'too_large' }, 413)
  const bytes = await readBodyCapped(c, MAX_FILE_BYTES)
  if (!bytes || bytes.length === 0) return c.json({ error: 'too_large' }, 413)
  if (uploadsBlocked(c.env)) return c.json({ error: 'scanner_unavailable' }, 503)
  const kind = sniffFile(bytes)
  if (!kind) return c.json({ error: 'unsupported_type' }, 415)
  const name = safeFileName(decodeHeader(c.req.header('x-file-name')), kind.ext)
  const count = await c.env.DB.prepare('SELECT COUNT(*) n FROM user_documents WHERE user_id=? AND deleted_at IS NULL').bind(uid).first<{ n: number }>()
  if ((count?.n ?? 0) >= MAX_VAULT_FILES) return c.json({ error: 'too_many_files' }, 409)
  const scan = await scanBytes(c.env, bytes)
  if (scan.status === 'infected') { await audit(c, 'file.rejected_infected', uid); return c.json({ error: 'infected' }, 422) }
  if (scan.status !== 'clean') return c.json({ error: 'scanner_unavailable' }, 503)
  const fileId = newId(), key = `u/${uid}/${fileId}`
  await c.env.DOCS.put(key, await seal(c.env.DATA_KEY, `file:${uid}:${fileId}`, bytes), { httpMetadata: { contentType: 'application/octet-stream' } })
  try {
    const inserted = await c.env.DB.prepare('INSERT INTO user_documents (id,user_id,r2_key,name,mime,size,created_at) SELECT ?,?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM user_documents WHERE user_id=? AND deleted_at IS NULL) < ? AND EXISTS (SELECT 1 FROM users WHERE id=? AND deleted_at IS NULL)')
      .bind(fileId, uid, key, name, kind.mime, bytes.length, Date.now(), uid, MAX_VAULT_FILES, uid).run()
    if (!inserted.meta.changes) {
      await c.env.DOCS.delete(key)
      return c.json({ error: 'too_many_files' }, 409)
    }
  } catch (e) { await c.env.DOCS.delete(key); throw e }
  await audit(c, 'vault.upload', uid, { fileId })
  return c.json({ id: fileId, name, mime: kind.mime, size: bytes.length }, 201)
})
authed.get('/files/:fileId', async (c) => {
  const fid = c.req.param('fileId'), uid = c.get('userId')
  if (!isUuid(fid)) return c.json({ error: 'not_found' }, 404)
  const f = await c.env.DB.prepare("SELECT r2_key,name,mime,scan_status FROM request_files WHERE id=? AND user_id=? AND deleted_at IS NULL AND (kind='source' OR delivery_id IN (SELECT id FROM deliveries WHERE status='published'))").bind(fid, uid).first<{ r2_key: string; name: string; mime: string; scan_status: string }>()
    ?? await c.env.DB.prepare("SELECT r2_key,name,mime,'clean' AS scan_status FROM user_documents WHERE id=? AND user_id=? AND deleted_at IS NULL").bind(fid, uid).first<{ r2_key: string; name: string; mime: string; scan_status: string }>()
  if (!f || f.scan_status === 'infected' || f.scan_status === 'error') return c.json({ error: 'not_found' }, 404)
  if (f.scan_status !== 'clean') return c.json({ error: 'scan_pending' }, 423) // same gate as staff: no verdict yet is not a clean verdict, even for the owner
  const obj = await c.env.DOCS.get(f.r2_key)
  if (!obj) return c.json({ error: 'not_found' }, 404)
  const plain = await open(c.env.DATA_KEY, `file:${uid}:${fid}`, new Uint8Array(await obj.arrayBuffer()))
  await audit(c, 'file.download', uid, { fileId: fid })
  return new Response(plain as BufferSource, { headers: { 'content-type': f.mime, 'content-disposition': `attachment; filename*=UTF-8''${encodeURIComponent(f.name)}`, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } })
})
authed.delete('/files/:fileId', async (c) => {
  const fid = c.req.param('fileId'), uid = c.get('userId')
  if (!isUuid(fid)) return c.json({ error: 'not_found' }, 404)
  const f = await c.env.DB.prepare("SELECT r2_key FROM request_files WHERE id=? AND user_id=? AND kind='source' AND deleted_at IS NULL").bind(fid, uid).first<{ r2_key: string }>()
  if (!f) {
    const v = await c.env.DB.prepare('SELECT r2_key FROM user_documents WHERE id=? AND user_id=? AND deleted_at IS NULL').bind(fid, uid).first<{ r2_key: string }>()
    if (!v) return c.json({ error: 'not_found' }, 404)
    await c.env.DOCS.delete(v.r2_key)
    await c.env.DB.prepare("UPDATE user_documents SET deleted_at=?, name='deleted', r2_key='deleted' WHERE id=?").bind(Date.now(), fid).run()
    await audit(c, 'vault.delete', uid, { fileId: fid })
    return c.json({ ok: true })
  }
  await c.env.DOCS.delete(f.r2_key)
  await c.env.DB.prepare('UPDATE request_files SET deleted_at=?, r2_key=? WHERE id=?').bind(Date.now(), 'deleted', fid).run()
  await audit(c, 'file.delete', uid, { fileId: fid })
  return c.json({ ok: true })
})

mountClientPasskeys(app, authed, issueSession)
app.route('/v1', authed)
app.route('/staff/v1', staff)
export default { fetch: (req: Request, env: Env, ctx: ExecutionContext) => {
  const path = new URL(req.url).pathname
  if (path.startsWith('/staff/v1/auth/') && req.headers.get(WEB_SESSION_HEADER) === '1')
    return webSession(req, r => app.fetch(r, env, ctx), '__Host-tp-staff', '/staff/v1/auth')
  return app.fetch(req, env, ctx)
}, scheduled: (_e: ScheduledController, env: Env, ctx: ExecutionContext) => { ctx.waitUntil(Promise.all([flushAll(env), fireReminders(env)])) } }
