import type { Env } from './types'
import { hmacHex, timingSafeEqual, sha256Hex, unb64, b64url } from './crypto'

export type SocialProvider = 'google' | 'apple'
const PROVIDERS = {
  google: { jwks: 'https://www.googleapis.com/oauth2/v3/certs', iss: ['https://accounts.google.com', 'accounts.google.com'] },
  apple: { jwks: 'https://appleid.apple.com/auth/keys', iss: ['https://appleid.apple.com'] },
} as const
export const isProvider = (x: unknown): x is SocialProvider => x === 'google' || x === 'apple'
const clientIds = (env: Env, p: SocialProvider) => ((p === 'google' ? env.GOOGLE_CLIENT_IDS : env.APPLE_CLIENT_IDS) ?? '').split(',').map((x) => x.trim()).filter(Boolean)
export const socialConfigured = (env: Env, p: SocialProvider) => clientIds(env, p).length > 0

type Jwk = JsonWebKey & { kid?: string }
const jwksCache = new Map<SocialProvider, { at: number; keys: Jwk[] }>()
async function keysFor(p: SocialProvider, force = false): Promise<Jwk[]> {
  const hit = jwksCache.get(p)
  if (hit && !force && Date.now() - hit.at < 3600_000) return hit.keys
  const r = await fetch(PROVIDERS[p].jwks)
  if (!r.ok) return hit?.keys ?? []
  const keys = ((await r.json()) as { keys?: Jwk[] }).keys ?? []
  jwksCache.set(p, { at: Date.now(), keys })
  return keys
}
const part = (s: string): Record<string, unknown> | null => { try { return JSON.parse(new TextDecoder().decode(unb64(s.replace(/-/g, '+').replace(/_/g, '/')))) } catch { return null } }

/** Verifies a Google / Apple ID token (RS256 signature, issuer, audience, expiry, nonce). Returns the stable subject or null. */
export async function verifyIdToken(env: Env, p: SocialProvider, token: string, nonce: string): Promise<{ sub: string; email?: string; name?: string } | null> {
  const ids = clientIds(env, p), seg = token.split('.')
  const [h64, b64s, s64] = seg
  if (!ids.length || seg.length !== 3 || !h64 || !b64s || !s64) return null
  const head = part(h64), body = part(b64s)
  if (!head || !body || head.alg !== 'RS256' || typeof head.kid !== 'string') return null
  let jwk = (await keysFor(p)).find((k) => k.kid === head.kid)
  if (!jwk) jwk = (await keysFor(p, true)).find((k) => k.kid === head.kid) // keys rotate
  if (!jwk) return null
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify'])
  const sig = unb64(s64.replace(/-/g, '+').replace(/_/g, '/'))
  if (!(await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, sig, new TextEncoder().encode(`${h64}.${b64s}`)))) return null
  const aud = Array.isArray(body.aud) ? body.aud : [body.aud]
  if (!(PROVIDERS[p].iss as readonly string[]).includes(String(body.iss)) || !aud.some((a) => ids.includes(String(a)))) return null
  if (typeof body.exp !== 'number' || body.exp * 1000 < Date.now() - 60_000) return null
  if (typeof body.sub !== 'string' || !body.sub || body.sub.length > 255) return null
  const want = p === 'apple' ? await sha256Hex(nonce) : nonce // Apple's token carries the SHA-256 the client sent
  if (!nonce || !(body.nonce === nonce || body.nonce === want)) return null
  // Google states whether it verified the address itself; only then may the email be trusted
  const verified = body.email_verified === true || body.email_verified === 'true'
  const email = verified && typeof body.email === 'string' && body.email.length <= 120 ? body.email.trim().toLowerCase() : undefined
  const name = typeof body.name === 'string' ? body.name.trim().slice(0, 80) : undefined
  return { sub: body.sub, email, name }
}

/** Stateless one-time-ish link token (10 min): proves "this Google/Apple identity was verified", used after the phone is confirmed. */
export async function makeLinkToken(env: Env, p: SocialProvider, sub: string): Promise<string> {
  const payload = b64url(new TextEncoder().encode(JSON.stringify({ p, s: sub, e: Date.now() + 600_000 })))
  return `${payload}.${await hmacHex(env.PEPPER, `sociallink:${payload}`)}`
}
export async function readLinkToken(env: Env, token: string): Promise<{ provider: SocialProvider; subject: string } | null> {
  const [payload, sig] = token.split('.')
  if (!payload || !sig || !timingSafeEqual(sig, await hmacHex(env.PEPPER, `sociallink:${payload}`))) return null
  const d = part(payload)
  if (!d || !isProvider(d.p) || typeof d.s !== 'string' || typeof d.e !== 'number' || d.e < Date.now()) return null
  return { provider: d.p, subject: d.s }
}
