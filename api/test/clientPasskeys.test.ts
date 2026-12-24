import { beforeAll, afterAll, describe, expect, it } from 'vitest'
import { getPlatformProxy } from 'wrangler'
import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { app } from '../src/index'
import type { Env } from '../src/types'

// Full client-passkey ceremony against a virtual authenticator (ES256,
// attestation "none"), so enrolment and sign-in are exercised for real —
// not just the guards. Client RP/origin are deliberately different from the
// API host (api.test) and from the staff RP, proving the separation.

let env: Env
let dispose: () => Promise<void>
const RP = 'app.example.test'
const ORIGIN = 'https://app.example.test'
const b64 = (n: number) => Buffer.from(crypto.getRandomValues(new Uint8Array(n))).toString('base64')
const b64url = (b: Uint8Array) => Buffer.from(b).toString('base64url')
let ipCounter = 0

async function call(method: string, path: string, opts: { body?: unknown; token?: string; env?: Env; headers?: Record<string, string> } = {}) {
  const headers: Record<string, string> = { 'cf-connecting-ip': `10.9.0.${++ipCounter % 250}`, ...(opts.headers ?? {}) }
  if (opts.body !== undefined) headers['content-type'] = 'application/json'
  if (opts.token) headers.authorization = `Bearer ${opts.token}`
  return app.fetch(new Request('https://api.test' + path, { method, headers, body: opts.body === undefined ? undefined : JSON.stringify(opts.body) }), opts.env ?? env)
}

async function login(phone: string) {
  const r = await call('POST', '/v1/auth/otp/request', { body: { phone, language: 'en' } })
  const j = await r.json() as { challengeId: string; devCode: string }
  const v = await call('POST', '/v1/auth/otp/verify', { body: { phone, challengeId: j.challengeId, code: j.devCode } })
  return v.json() as Promise<{ accessToken: string; refreshToken: string }>
}

// --- minimal CBOR for the attestation object / COSE key ---
const cborHead = (major: number, n: number): number[] =>
  n < 24 ? [(major << 5) | n] : n < 256 ? [(major << 5) | 24, n] : [(major << 5) | 25, n >> 8, n & 255]
const cborInt = (n: number) => (n >= 0 ? cborHead(0, n) : cborHead(1, -1 - n))
const cborBytes = (b: Uint8Array) => [...cborHead(2, b.length), ...b]
const cborText = (s: string) => { const b = new TextEncoder().encode(s); return [...cborHead(3, b.length), ...b] }

class VirtualAuthenticator {
  credId = crypto.getRandomValues(new Uint8Array(32))
  counter = 0
  private key!: CryptoKeyPair
  private x!: Uint8Array
  private y!: Uint8Array
  static async create() {
    const a = new VirtualAuthenticator()
    a.key = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']) as CryptoKeyPair
    const jwk = await crypto.subtle.exportKey('jwk', a.key.publicKey) as JsonWebKey
    a.x = new Uint8Array(Buffer.from(jwk.x!, 'base64url'))
    a.y = new Uint8Array(Buffer.from(jwk.y!, 'base64url'))
    return a
  }
  get id() { return b64url(this.credId) }
  cosePublicKey(): Uint8Array {
    return new Uint8Array([
      ...cborHead(5, 5),
      ...cborInt(1), ...cborInt(2),   // kty: EC2
      ...cborInt(3), ...cborInt(-7),  // alg: ES256
      ...cborInt(-1), ...cborInt(1),  // crv: P-256
      ...cborInt(-2), ...cborBytes(this.x),
      ...cborInt(-3), ...cborBytes(this.y),
    ])
  }
  private async authData(rpId: string, flags: number, attested: boolean) {
    const rpHash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(rpId)))
    const head = [...rpHash, flags, 0, 0, 0, ++this.counter]
    if (!attested) return new Uint8Array(head)
    return new Uint8Array([
      ...head, ...new Uint8Array(16), // AAGUID
      this.credId.length >> 8, this.credId.length & 255, ...this.credId,
      ...this.cosePublicKey(),
    ])
  }
  async register(challenge: string, opts: { origin?: string; rpId?: string; uv?: boolean } = {}) {
    const clientData = new TextEncoder().encode(JSON.stringify({
      type: 'webauthn.create', challenge, origin: opts.origin ?? ORIGIN, crossOrigin: false,
    }))
    const authData = await this.authData(opts.rpId ?? RP, opts.uv === false ? 0x41 : 0x45, true) // UP|AT (+UV)
    const attestation = new Uint8Array([
      ...cborHead(5, 3),
      ...cborText('fmt'), ...cborText('none'),
      ...cborText('attStmt'), ...cborHead(5, 0),
      ...cborText('authData'), ...cborBytes(authData),
    ])
    return {
      id: this.id, rawId: this.id, type: 'public-key', authenticatorAttachment: 'platform',
      response: { clientDataJSON: b64url(clientData), attestationObject: b64url(attestation), transports: ['internal'] },
      clientExtensionResults: {},
    }
  }
  async assert(challenge: string, opts: { origin?: string; rpId?: string; uv?: boolean; userHandle?: string } = {}) {
    const clientData = new TextEncoder().encode(JSON.stringify({
      type: 'webauthn.get', challenge, origin: opts.origin ?? ORIGIN, crossOrigin: false,
    }))
    const authData = await this.authData(opts.rpId ?? RP, opts.uv === false ? 0x01 : 0x05, false) // UP (+UV)
    const clientHash = new Uint8Array(await crypto.subtle.digest('SHA-256', clientData))
    const signed = new Uint8Array([...authData, ...clientHash])
    const raw = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, this.key.privateKey, signed))
    const derInt = (b: Uint8Array) => { const t = b[0]! & 0x80 ? [0, ...b] : [...b]; return [0x02, t.length, ...t] }
    const body = [...derInt(raw.slice(0, 32)), ...derInt(raw.slice(32))]
    const signature = new Uint8Array([0x30, body.length, ...body])
    return {
      id: this.id, rawId: this.id, type: 'public-key', authenticatorAttachment: 'platform',
      response: {
        clientDataJSON: b64url(clientData), authenticatorData: b64url(authData),
        signature: b64url(signature), userHandle: opts.userHandle ?? null,
      },
      clientExtensionResults: {},
    }
  }
}

async function enrol(token: string, auth: VirtualAuthenticator, deviceName = 'Test phone') {
  const o = await call('POST', '/v1/me/passkeys/register/options', { token, body: {} })
  const oj = await o.json() as { challengeId: string; options: { challenge: string } }
  const response = await auth.register(oj.options.challenge)
  const v = await call('POST', '/v1/me/passkeys/register/verify', { token, body: { challengeId: oj.challengeId, response, deviceName } })
  return { optionsRes: o, options: oj, verifyRes: v }
}

async function passkeyLogin(auth: VirtualAuthenticator, opts: Parameters<VirtualAuthenticator['assert']>[1] = {}) {
  const o = await call('POST', '/v1/auth/passkey/options', { body: {} })
  const oj = await o.json() as { challengeId: string; options: { challenge: string } }
  const response = await auth.assert(oj.options.challenge, opts)
  const v = await call('POST', '/v1/auth/passkey/verify', { body: { challengeId: oj.challengeId, response } })
  return { optionsRes: o, options: oj, response, verifyRes: v }
}

beforeAll(async () => {
  const p = await getPlatformProxy<Env>({ configPath: new URL('../wrangler.toml', import.meta.url).pathname, persist: false })
  dispose = p.dispose
  env = {
    ...p.env, PEPPER: b64(32), DATA_KEY: b64(32), ENVIRONMENT: 'test', DEV_OTP_ECHO: '1', SCANNER_MODE: 'fake-test',
    CLIENT_WEBAUTHN_RP_ID: RP, CLIENT_WEBAUTHN_ORIGINS: ORIGIN,
  } as Env
  const dir = fileURLToPath(new URL('../migrations/', import.meta.url).href)
  for (const file of readdirSync(dir).filter((f: string) => f.endsWith('.sql')).sort()) {
    const sql: string = readFileSync(join(dir, file), 'utf8')
    const stmts = sql.split(/;\s*\n/).map((x: string) => x.trim()).filter(Boolean)
    await env.DB.batch(stmts.map((x) => env.DB.prepare(x)))
  }
})
afterAll(async () => { await dispose?.() })

describe('client passkeys', () => {
  it('enrols inside the account and signs in with the passkey (full ceremony)', async () => {
    const { accessToken } = await login('+971521190001')
    const auth = await VirtualAuthenticator.create()
    const { optionsRes, options, verifyRes } = await enrol(accessToken, auth)
    expect(optionsRes.status).toBe(200)
    const opts = options.options as unknown as { rp: { id: string }; authenticatorSelection: { userVerification: string; residentKey: string }; user: { id: string } }
    expect(opts.rp.id).toBe(RP)
    expect(opts.authenticatorSelection.userVerification).toBe('required')
    expect(opts.authenticatorSelection.residentKey).toBe('required')
    expect(Buffer.from(opts.user.id, 'base64url').toString()).toMatch(/^client:/) // namespaced handle
    expect(verifyRes.status).toBe(200)

    const list = await (await call('GET', '/v1/me/passkeys', { token: accessToken })).json() as { passkeys: { device_name: string }[] }
    expect(list.passkeys).toHaveLength(1)
    expect(list.passkeys[0]!.device_name).toBe('Test phone')

    const { verifyRes: loginRes } = await passkeyLogin(auth)
    expect(loginRes.status).toBe(200)
    const session = await loginRes.json() as { accessToken: string; isNewUser: boolean }
    expect(session.isNewUser).toBe(false)
    expect((await call('GET', '/v1/me', { token: session.accessToken })).status).toBe(200)
  })

  it('requires an account session and a recent sign-in to enrol or delete', async () => {
    const auth = await VirtualAuthenticator.create()
    expect((await call('POST', '/v1/me/passkeys/register/options', { body: {} })).status).toBe(401)
    const { accessToken } = await login('+971521190002')
    await enrol(accessToken, auth)
    // Age the session past the 15-minute reauth window (access token itself still valid).
    await env.DB.prepare('UPDATE sessions SET created_at=? WHERE access_expires_at>?').bind(Date.now() - 16 * 60 * 1000, Date.now()).run()
    expect((await call('POST', '/v1/me/passkeys/register/options', { token: accessToken, body: {} })).status).toBe(403)
    const list = await (await call('GET', '/v1/me/passkeys', { token: accessToken })).json() as { passkeys: { id: string }[] }
    expect((await call('DELETE', `/v1/me/passkeys/${list.passkeys[0]!.id}`, { token: accessToken })).status).toBe(403)
    // A fresh sign-in reopens the window.
    const fresh = await login('+971521190002')
    expect((await call('DELETE', `/v1/me/passkeys/${list.passkeys[0]!.id}`, { token: fresh.accessToken })).status).toBe(200)
  })

  it('burns challenges: replay, expiry and wrong purpose all fail', async () => {
    const { accessToken } = await login('+971521190003')
    const auth = await VirtualAuthenticator.create()
    await enrol(accessToken, auth)
    const first = await passkeyLogin(auth)
    expect(first.verifyRes.status).toBe(200)
    const replay = await call('POST', '/v1/auth/passkey/verify', { body: { challengeId: first.options.challengeId, response: first.response } })
    expect(replay.status).toBe(401) // reused challenge

    const o = await (await call('POST', '/v1/auth/passkey/options', { body: {} })).json() as { challengeId: string; options: { challenge: string } }
    await env.DB.prepare('UPDATE client_webauthn_challenges SET expires_at=? WHERE id=?').bind(Date.now() - 1, o.challengeId).run()
    const expired = await call('POST', '/v1/auth/passkey/verify', { body: { challengeId: o.challengeId, response: await auth.assert(o.options.challenge) } })
    expect(expired.status).toBe(401)

    // A register challenge cannot be spent at the login endpoint (and vice versa).
    const ro = await (await call('POST', '/v1/me/passkeys/register/options', { token: accessToken, body: {} })).json() as { challengeId: string; options: { challenge: string } }
    const cross = await call('POST', '/v1/auth/passkey/verify', { body: { challengeId: ro.challengeId, response: await auth.assert(ro.options.challenge) } })
    expect(cross.status).toBe(401)
  })

  it('rejects wrong origin, wrong RP, missing user verification and a foreign Origin header', async () => {
    const { accessToken } = await login('+971521190004')
    const auth = await VirtualAuthenticator.create()
    await enrol(accessToken, auth)
    expect((await passkeyLogin(auth, { origin: 'https://evil.example' })).verifyRes.status).toBe(401)
    expect((await passkeyLogin(auth, { rpId: 'evil.example' })).verifyRes.status).toBe(401)
    expect((await passkeyLogin(auth, { uv: false })).verifyRes.status).toBe(401)
    expect((await call('POST', '/v1/auth/passkey/options', { body: {}, headers: { origin: 'https://evil.example' } })).status).toBe(503)
    expect((await passkeyLogin(auth)).verifyRes.status).toBe(200) // the real thing still works
  })

  it('keeps staff and client credentials completely separate', async () => {
    const { accessToken } = await login('+971521190005')
    const clientAuth = await VirtualAuthenticator.create()
    await enrol(accessToken, clientAuth)

    // A credential that exists only as a STAFF passkey cannot sign in as a client,
    // even with a perfectly valid assertion for the client RP/origin.
    const staffAuth = await VirtualAuthenticator.create()
    const staffId = crypto.randomUUID()
    await env.DB.prepare("INSERT INTO staff (id,phone_hash,phone_enc,name,role,active,created_at) VALUES (?,?,?,?,?,1,?)")
      .bind(staffId, `hash-${staffId}`, 'enc', 'Staff Only', 'agent', Date.now()).run()
    await env.DB.prepare('INSERT INTO staff_passkeys (id,staff_id,credential_id,public_key,counter,transports,device_name,created_at) VALUES (?,?,?,?,?,?,?,?)')
      .bind(crypto.randomUUID(), staffId, staffAuth.id, Buffer.from(staffAuth.cosePublicKey()).toString('base64'), 0, '[]', 'Staff device', Date.now()).run()
    expect((await passkeyLogin(staffAuth)).verifyRes.status).toBe(401)
    // ...and it cannot be enrolled as a client passkey either.
    expect((await enrol(accessToken, staffAuth)).verifyRes.status).toBe(409)

    // Vice versa: the client credential is unknown to the staff sign-in.
    const so = await (await call('POST', '/staff/v1/auth/passkey/options', { body: {} })).json() as { challengeId: string; options: { challenge: string } }
    const staffAttempt = await call('POST', '/staff/v1/auth/passkey/verify', {
      body: { challengeId: so.challengeId, response: await clientAuth.assert(so.options.challenge, { origin: 'https://api.test', rpId: 'api.test' }) },
    })
    expect(staffAttempt.status).toBe(401)
  })

  it('lists and deletes devices, scoped to the owner', async () => {
    const a = await login('+971521190006')
    const b = await login('+971521190007')
    const auth = await VirtualAuthenticator.create()
    await enrol(a.accessToken, auth, 'A phone')
    const list = await (await call('GET', '/v1/me/passkeys', { token: a.accessToken })).json() as { passkeys: { id: string }[] }
    expect(list.passkeys).toHaveLength(1)
    expect((await call('DELETE', `/v1/me/passkeys/${list.passkeys[0]!.id}`, { token: b.accessToken })).status).toBe(404)
    expect((await call('DELETE', `/v1/me/passkeys/${list.passkeys[0]!.id}`, { token: a.accessToken })).status).toBe(200)
    expect((await passkeyLogin(auth)).verifyRes.status).toBe(401) // deleted device can no longer sign in
  })

  it('deleting the account removes its passkeys', async () => {
    const { accessToken } = await login('+971521190008')
    const auth = await VirtualAuthenticator.create()
    await enrol(accessToken, auth)
    expect((await passkeyLogin(auth)).verifyRes.status).toBe(200)
    expect((await call('DELETE', '/v1/me', { token: accessToken, body: { confirm: 'DELETE' } })).status).toBe(200)
    const left = await env.DB.prepare('SELECT COUNT(*) n FROM client_passkeys WHERE credential_id=?').bind(auth.id).first<{ n: number }>()
    expect(left?.n).toBe(0)
    expect((await passkeyLogin(auth)).verifyRes.status).toBe(401)
  })

  it('fails closed in production when the client RP/origins are not configured', async () => {
    const prod = { ...env, ENVIRONMENT: 'production', CLIENT_WEBAUTHN_RP_ID: undefined, CLIENT_WEBAUTHN_ORIGINS: undefined } as Env
    expect((await call('POST', '/v1/auth/passkey/options', { body: {}, env: prod })).status).toBe(503)
    const misconfigured = { ...env, ENVIRONMENT: 'production', CLIENT_WEBAUTHN_RP_ID: RP, CLIENT_WEBAUTHN_ORIGINS: 'https://unrelated.example' } as Env
    expect((await call('POST', '/v1/auth/passkey/options', { body: {}, env: misconfigured })).status).toBe(503)
  })
})
