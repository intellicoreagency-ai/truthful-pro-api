import type { Hono } from 'hono'
import { generateAuthenticationOptions, generateRegistrationOptions, verifyAuthenticationResponse, verifyRegistrationResponse } from '@simplewebauthn/server'
import type { Env, Vars } from './types'
import { b64, b64url, newId, unb64 } from './crypto'
import { isUuid } from './validate'
import { allow, audit, clientIp, jsonBody, type C } from './security'

// ---------- client (customer) passkeys: WebAuthn sign-in for the biometric button ----------
// Deliberately separate from staff passkeys (staff.ts / staff_passkeys):
//  - own tables (client_passkeys, client_webauthn_challenges), own routes under /v1,
//  - namespaced WebAuthn user handle ("client:<user_id>"),
//  - own RP ID / origin configuration (CLIENT_WEBAUTHN_RP_ID / CLIENT_WEBAUTHN_ORIGINS),
//  - enrolment rejects any credential id already enrolled for staff (and staff
//    enrolment rejects client credential ids), so one credential can never live
//    in both namespaces. Each sign-in path only ever reads its own table.
// The fingerprint/face never leaves the device; the server stores only a public
// key. User verification is required for enrolment and for sign-in.

type App = Hono<{ Bindings: Env; Variables: Vars }>
type IssueSession = (c: C, userId: string) => Promise<{ accessToken: string; refreshToken: string; expiresIn: number }>

const CHALLENGE_TTL = 3 * 60 * 1000 // short-lived, single-use
const REAUTH_WINDOW = 15 * 60 * 1000 // enrol/delete only shortly after a real sign-in
const MAX_DEVICES = 10

/**
 * RP ID + allowed origins for CLIENT passkeys. In production/staging both must
 * be configured explicitly (e.g. CLIENT_WEBAUTHN_RP_ID=app.truthfulclearance.com,
 * CLIENT_WEBAUTHN_ORIGINS=https://app.truthfulclearance.com): there is no
 * fallback to the request host, so a request arriving on some other hostname
 * can never mint or use a client passkey. Outside production/staging (tests,
 * local dev) the request host/origin is used, like staff passkeys.
 * Returns null when not configured or misconfigured: callers fail closed (503).
 */
function rp(c: C): { rpID: string; origins: string[] } | null {
  const rpID = c.env.CLIENT_WEBAUTHN_RP_ID?.trim()
  const origins = (c.env.CLIENT_WEBAUTHN_ORIGINS ?? '').split(',').map((x) => x.trim()).filter(Boolean)
  if (!rpID || !origins.length) {
    if (c.env.ENVIRONMENT === 'production' || c.env.ENVIRONMENT === 'staging') return null
    const u = new URL(c.req.url)
    return { rpID: u.hostname, origins: [u.origin] }
  }
  // Every web origin must be https and its host must be the RP ID or a subdomain
  // of it; anything else is a misconfiguration, not something to silently allow.
  // Non-web origins (native apps, e.g. android:apk-key-hash:...) are passed
  // through as configured: they can only be set by whoever controls the Worker
  // configuration, and SimpleWebAuthn still checks them exactly.
  for (const o of origins) {
    if (o.startsWith('https://')) {
      let host: string
      try { host = new URL(o).hostname } catch { return null }
      if (host !== rpID && !host.endsWith(`.${rpID}`)) return null
    }
  }
  return { rpID, origins }
}

/** Browser requests carry an Origin header: if present it must be allow-listed. */
const originHeaderOk = (c: C, origins: string[]) => {
  const o = c.req.header('origin')
  return !o || origins.includes(o)
}

async function saveChallenge(c: C, challenge: string, purpose: 'register' | 'login', userId: string | null, rpID: string) {
  const id = newId()
  await c.env.DB.prepare('INSERT INTO client_webauthn_challenges (id,challenge,purpose,user_id,rp_id,expires_at) VALUES (?,?,?,?,?,?)')
    .bind(id, challenge, purpose, userId, rpID, Date.now() + CHALLENGE_TTL).run()
  if (Math.random() < 0.05) await c.env.DB.prepare('DELETE FROM client_webauthn_challenges WHERE expires_at < ?').bind(Date.now() - 3600_000).run()
  return id
}

/** A challenge can be used exactly once: it is burnt atomically, even if verification then fails. */
async function takeChallenge(c: C, id: unknown, purpose: 'register' | 'login', userId: string | null) {
  if (typeof id !== 'string' || !isUuid(id)) return null
  const row = await c.env.DB.prepare(
    `UPDATE client_webauthn_challenges SET used_at=?
     WHERE id=? AND purpose=? AND used_at IS NULL AND expires_at>? AND user_id IS ?
     RETURNING challenge, rp_id`
  ).bind(Date.now(), id, purpose, Date.now(), userId).first<{ challenge: string; rp_id: string }>()
  return row ?? null
}

/** Enrolment and device deletion need a recent real sign-in, not just a refreshed session. */
async function recentlySignedIn(c: C): Promise<boolean> {
  const s = await c.env.DB.prepare('SELECT created_at FROM sessions WHERE id=? AND user_id=? AND revoked_at IS NULL')
    .bind(c.get('sessionId'), c.get('userId')).first<{ created_at: number }>()
  return !!s && Date.now() - s.created_at < REAUTH_WINDOW
}

export function mountClientPasskeys(app: App, authed: App, issueSession: IssueSession) {
  // ----- enrol a device (inside the account, shortly after sign-in) -----
  authed.post('/me/passkeys/register/options', async (c) => {
    const cfg = rp(c)
    if (!cfg || !originHeaderOk(c, cfg.origins)) return c.json({ error: 'not_configured' }, 503)
    if (!(await recentlySignedIn(c))) return c.json({ error: 'reauth_required' }, 403)
    if (!(await allow(c.env, `cpkr:${c.get('userId')}`, 10, 3600))) return c.json({ error: 'too_many_requests' }, 429)
    const me = await c.env.DB.prepare('SELECT display_name FROM users WHERE id=? AND deleted_at IS NULL').bind(c.get('userId')).first<{ display_name: string | null }>()
    if (!me) return c.json({ error: 'unauthorized' }, 401)
    const existing = await c.env.DB.prepare('SELECT credential_id FROM client_passkeys WHERE user_id=?').bind(c.get('userId')).all<{ credential_id: string }>()
    if (existing.results.length >= MAX_DEVICES) return c.json({ error: 'too_many_devices' }, 409)
    const label = me.display_name?.trim() || 'Truthful client'
    const options = await generateRegistrationOptions({
      rpName: 'TRUTHFUL PRO', rpID: cfg.rpID,
      userName: label, userDisplayName: label,
      userID: new Uint8Array(new TextEncoder().encode(`client:${c.get('userId')}`)),
      attestationType: 'none',
      excludeCredentials: existing.results.map((x) => ({ id: x.credential_id })),
      authenticatorSelection: { residentKey: 'required', userVerification: 'required' },
    })
    return c.json({ challengeId: await saveChallenge(c, options.challenge, 'register', c.get('userId'), cfg.rpID), options })
  })

  authed.post('/me/passkeys/register/verify', async (c) => {
    const cfg = rp(c)
    if (!cfg || !originHeaderOk(c, cfg.origins)) return c.json({ error: 'not_configured' }, 503)
    if (!(await recentlySignedIn(c))) return c.json({ error: 'reauth_required' }, 403)
    const b = await jsonBody(c, 16 * 1024)
    const ch = await takeChallenge(c, b?.challengeId, 'register', c.get('userId'))
    if (!ch || ch.rp_id !== cfg.rpID || !b?.response) return c.json({ error: 'invalid_request' }, 400)
    let v
    try {
      v = await verifyRegistrationResponse({
        response: b.response as never, expectedChallenge: ch.challenge,
        expectedOrigin: cfg.origins, expectedRPID: cfg.rpID, requireUserVerification: true,
      })
    } catch { return c.json({ error: 'verification_failed' }, 400) }
    if (!v.verified || !v.registrationInfo) return c.json({ error: 'verification_failed' }, 400)
    const cred = v.registrationInfo.credential
    // One credential, one namespace: a staff passkey can never become a client passkey.
    const staffCred = await c.env.DB.prepare('SELECT id FROM staff_passkeys WHERE credential_id=?').bind(cred.id).first()
    if (staffCred) return c.json({ error: 'credential_taken' }, 409)
    const count = await c.env.DB.prepare('SELECT COUNT(*) n FROM client_passkeys WHERE user_id=?').bind(c.get('userId')).first<{ n: number }>()
    if ((count?.n ?? 0) >= MAX_DEVICES) return c.json({ error: 'too_many_devices' }, 409)
    const name = typeof b.deviceName === 'string' && b.deviceName.trim() ? b.deviceName.trim().slice(0, 60) : 'Device'
    try {
      await c.env.DB.prepare('INSERT INTO client_passkeys (id,user_id,credential_id,public_key,counter,transports,device_name,created_at) VALUES (?,?,?,?,?,?,?,?)')
        .bind(newId(), c.get('userId'), cred.id, b64(cred.publicKey), cred.counter, JSON.stringify(cred.transports ?? []), name, Date.now()).run()
    } catch { return c.json({ error: 'credential_taken' }, 409) }
    await audit(c, 'auth.passkey_add', c.get('userId'))
    return c.json({ ok: true })
  })

  authed.get('/me/passkeys', async (c) => {
    const r = await c.env.DB.prepare('SELECT id,device_name,created_at,last_used_at FROM client_passkeys WHERE user_id=? ORDER BY created_at').bind(c.get('userId')).all()
    return c.json({ passkeys: r.results })
  })

  authed.delete('/me/passkeys/:id', async (c) => {
    if (!(await recentlySignedIn(c))) return c.json({ error: 'reauth_required' }, 403)
    const id = c.req.param('id')
    if (!isUuid(id)) return c.json({ error: 'not_found' }, 404)
    const r = await c.env.DB.prepare('DELETE FROM client_passkeys WHERE id=? AND user_id=?').bind(id, c.get('userId')).run()
    if (!r.meta.changes) return c.json({ error: 'not_found' }, 404)
    await audit(c, 'auth.passkey_remove', c.get('userId'))
    return c.json({ ok: true })
  })

  // ----- sign in with a passkey (the biometric button) -----
  // Discoverable credential: no phone/email is typed, the device offers its
  // saved passkey and the user verifies with fingerprint/face/PIN.
  app.post('/v1/auth/passkey/options', async (c) => {
    const cfg = rp(c)
    if (!cfg || !originHeaderOk(c, cfg.origins)) return c.json({ error: 'not_configured' }, 503)
    if (!(await allow(c.env, `cpko:${clientIp(c)}`, 60, 600))) return c.json({ error: 'too_many_requests' }, 429)
    const options = await generateAuthenticationOptions({ rpID: cfg.rpID, userVerification: 'required' })
    return c.json({ challengeId: await saveChallenge(c, options.challenge, 'login', null, cfg.rpID), options })
  })

  app.post('/v1/auth/passkey/verify', async (c) => {
    const cfg = rp(c)
    if (!cfg || !originHeaderOk(c, cfg.origins)) return c.json({ error: 'not_configured' }, 503)
    if (!(await allow(c.env, `cpkv:${clientIp(c)}`, 30, 600))) return c.json({ error: 'too_many_requests' }, 429)
    const b = await jsonBody(c, 16 * 1024)
    const ch = await takeChallenge(c, b?.challengeId, 'login', null)
    const resp = b?.response as { id?: string; response?: { userHandle?: string | null } } | undefined
    if (!ch || ch.rp_id !== cfg.rpID || !resp || typeof resp.id !== 'string') return c.json({ error: 'invalid_passkey' }, 401)
    // Client table only: a staff credential id is simply unknown here.
    const row = await c.env.DB.prepare(
      `SELECT k.id kid,k.public_key,k.counter,k.transports,k.credential_id,u.id user_id
       FROM client_passkeys k JOIN users u ON u.id=k.user_id
       WHERE k.credential_id=? AND u.deleted_at IS NULL`
    ).bind(resp.id).first<{ kid: string; public_key: string; counter: number; transports: string | null; credential_id: string; user_id: string }>()
    if (!row) { await audit(c, 'auth.passkey_fail', null); return c.json({ error: 'invalid_passkey' }, 401) }
    // If the authenticator returns a user handle it must be this client's namespaced handle.
    const handle = resp.response?.userHandle
    if (handle && handle !== b64url(new TextEncoder().encode(`client:${row.user_id}`))) {
      await audit(c, 'auth.passkey_fail', null); return c.json({ error: 'invalid_passkey' }, 401)
    }
    let v
    try {
      v = await verifyAuthenticationResponse({
        response: b?.response as never, expectedChallenge: ch.challenge,
        expectedOrigin: cfg.origins, expectedRPID: cfg.rpID, requireUserVerification: true,
        credential: { id: row.credential_id, publicKey: new Uint8Array(unb64(row.public_key)), counter: row.counter, transports: JSON.parse(row.transports ?? '[]') },
      })
    } catch { await audit(c, 'auth.passkey_fail', null); return c.json({ error: 'invalid_passkey' }, 401) }
    if (!v.verified) return c.json({ error: 'invalid_passkey' }, 401)
    await c.env.DB.prepare('UPDATE client_passkeys SET counter=?, last_used_at=? WHERE id=?').bind(v.authenticationInfo.newCounter, Date.now(), row.kid).run()
    await audit(c, 'auth.passkey_login', row.user_id)
    return c.json({ ...(await issueSession(c, row.user_id)), isNewUser: false })
  })
}
