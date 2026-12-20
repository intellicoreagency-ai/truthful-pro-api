import { createRemoteJWKSet, jwtVerify } from 'jose'
import { hmacHex, newId, randomToken, sha256Hex } from './crypto'
import { allow, audit, clientIp, jsonBody, type C } from './security'
import type { Env } from './types'

const providers = {
  google: {
    jwks: createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs')),
    issuer: ['https://accounts.google.com', 'accounts.google.com'],
  },
  apple: {
    jwks: createRemoteJWKSet(new URL('https://appleid.apple.com/auth/keys')),
    issuer: 'https://appleid.apple.com',
  },
}

export type SocialProvider = keyof typeof providers

function audiences(env: Env, provider: SocialProvider) {
  if (env.ENVIRONMENT !== 'staging') return []
  const configured = provider === 'google' ? env.GOOGLE_CLIENT_IDS : env.APPLE_CLIENT_IDS
  return (configured ?? '').split(',').map((id) => id.trim()).filter(Boolean)
}

type SessionIssuer = (c: C, userId: string) => Promise<{ accessToken: string; refreshToken: string; expiresIn: number }>

export function socialSignIn(issueSession: SessionIssuer) {
  return async (c: C) => {
    if (c.env.ENVIRONMENT !== 'staging') return c.json({ error: 'social_auth_not_ready' }, 404)
    if (!(await allow(c.env, `social:i:${clientIp(c)}`, 30, 600))) return c.json({ error: 'too_many_requests' }, 429)
    const body = await jsonBody(c)
    const provider = body?.provider
    if ((provider !== 'google' && provider !== 'apple') || typeof body?.idToken !== 'string' || body.idToken.length > 8192) {
      return c.json({ error: 'invalid_request' }, 400)
    }
    const audience = audiences(c.env, provider)
    if (!audience.length) return c.json({ error: 'social_auth_not_ready' }, 404)
    const { jwks, issuer } = providers[provider]
    const nonce = typeof body.nonce === 'string' && /^[a-zA-Z0-9_-]{16,128}$/.test(body.nonce) ? body.nonce : ''
    const verified = await jwtVerify(body.idToken, jwks, {
      algorithms: ['RS256'], issuer, audience, requiredClaims: ['sub', 'exp'],
    }).catch(() => null)
    const claims = verified?.payload
    if (!claims?.sub || claims.sub.length > 255) return c.json({ error: 'invalid_token' }, 401)
    if (provider === 'apple' && (!nonce || claims.nonce !== await sha256Hex(nonce))) {
      return c.json({ error: 'invalid_token' }, 401)
    }
    if (provider === 'google' && body.nonce !== undefined && (!nonce || claims.nonce !== nonce)) {
      return c.json({ error: 'invalid_token' }, 401)
    }
    if (!(await allow(c.env, `social:s:${provider}:${claims.sub}`, 10, 900))) return c.json({ error: 'too_many_requests' }, 429)

    const db = c.env.DB
    const identity = await db.prepare(`
      SELECT i.user_id FROM user_identities i JOIN users u ON u.id=i.user_id
      WHERE i.provider=? AND i.subject=? AND u.deleted_at IS NULL
    `).bind(provider, claims.sub).first<{ user_id: string }>()
    if (identity) {
      const session = await issueSession(c, identity.user_id)
      await audit(c, 'auth.social_login', identity.user_id, { provider })
      return c.json({ ...session, isNewUser: false, status: 'signed_in' })
    }

    const emailHash = typeof claims.email === 'string' && claims.email.length <= 254 &&
      (claims.email_verified === true || claims.email_verified === 'true')
      ? await hmacHex(c.env.PEPPER, `email:${claims.email.trim().toLowerCase()}`) : null
    const linkToken = randomToken(32)
    const now = Date.now()
    await db.batch([
      db.prepare('DELETE FROM social_link_tokens WHERE expires_at<=?').bind(now),
      db.prepare('INSERT INTO social_link_tokens (token_hash,provider,subject,email_hash,expires_at) VALUES (?,?,?,?,?)')
        .bind(await sha256Hex(linkToken), provider, claims.sub, emailHash, now + 600_000),
    ])
    return c.json({ status: 'phone_required', linkToken })
  }
}

export async function linkSocialIdentity(c: C) {
  if (!Object.keys(providers).some((p) => audiences(c.env, p as SocialProvider).length)) {
    return c.json({ error: 'social_auth_not_ready' }, 404)
  }
  const body = await jsonBody(c)
  if (typeof body?.linkToken !== 'string' || !/^[a-zA-Z0-9_-]{43}$/.test(body.linkToken)) {
    return c.json({ error: 'invalid_request' }, 400)
  }
  const userId = c.get('userId')
  if (!(await allow(c.env, `social:link:${userId}`, 10, 900))) return c.json({ error: 'too_many_requests' }, 429)

  const tokenHash = await sha256Hex(body.linkToken)
  const db = c.env.DB
  const now = Date.now()
  const token = await db.prepare('SELECT provider FROM social_link_tokens WHERE token_hash=? AND expires_at>?')
    .bind(tokenHash, now).first<{ provider: SocialProvider }>()
  if (!token || !audiences(c.env, token.provider).length) return c.json({ error: 'invalid_token' }, 401)

  // The D1 batch serializes token use and identity linking. A conflict never reassigns ownership.
  const [, consumed] = await db.batch([
    db.prepare(`
      INSERT INTO user_identities (id,user_id,provider,subject,email_hash,created_at)
      SELECT ?,u.id,t.provider,t.subject,t.email_hash,?
      FROM social_link_tokens t JOIN users u ON u.id=? AND u.deleted_at IS NULL
      WHERE t.token_hash=? AND t.expires_at>?
      ON CONFLICT (provider,subject) DO NOTHING
    `).bind(newId(), now, userId, tokenHash, now),
    db.prepare(`
      DELETE FROM social_link_tokens WHERE token_hash=? AND expires_at>? AND EXISTS (
        SELECT 1 FROM user_identities i
        WHERE i.provider=social_link_tokens.provider AND i.subject=social_link_tokens.subject AND i.user_id=?
      )
    `).bind(tokenHash, now, userId),
  ])
  if (!consumed?.meta.changes) {
    const owner = await db.prepare(`
      SELECT i.user_id FROM social_link_tokens t JOIN user_identities i
      ON i.provider=t.provider AND i.subject=t.subject
      WHERE t.token_hash=? AND t.expires_at>?
    `).bind(tokenHash, now).first<{ user_id: string }>()
    return owner && owner.user_id !== userId ? c.json({ error: 'identity_taken' }, 409) : c.json({ error: 'invalid_token' }, 401)
  }
  await audit(c, 'auth.social_link', userId, { provider: token.provider })
  return c.json({ ok: true })
}
