// Same-origin browser auth gateway. Native/API clients continue to use JSON bearer tokens.
const TOKEN = /^[A-Za-z0-9_-]{40,64}$/
export const WEB_SESSION_HEADER = 'x-truthful-web-session'
export const WEB_SESSION_MARKER = 'web-session'

type Forward = (request: Request) => Promise<Response> | Response

export async function webSession(req: Request, forward: Forward, name: string, prefix: string): Promise<Response> {
  const url = new URL(req.url)
  const json = (body: unknown, status: number, cookie?: string) => new Response(JSON.stringify(body), {
    status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'strict-transport-security': 'max-age=63072000; includeSubDomains; preload', 'x-frame-options': 'DENY', 'content-security-policy': "default-src 'none'; frame-ancestors 'none'",
      ...(cookie ? { 'set-cookie': cookie } : {}) },
  })
  const attrs = '; Path=/; Secure; HttpOnly; SameSite=Strict'
  const expire = name + '=' + attrs + '; Max-Age=0'
  if (req.method !== 'POST' || req.headers.get(WEB_SESSION_HEADER) !== '1' ||
      req.headers.get('origin') !== url.origin || !url.pathname.startsWith(prefix + '/')) {
    return json({ error: 'forbidden_origin' }, 403)
  }
  const token = req.headers.get('cookie')?.split(';').map(x => x.trim()).find(x => x.startsWith(name + '='))?.slice(name.length + 1)
  const valid = !!token && TOKEN.test(token)
  const headers = new Headers(req.headers)
  headers.delete('cookie')
  headers.delete(WEB_SESSION_HEADER)
  const send = (path: string, body: string, authorization?: string) => {
    const h = new Headers(headers)
    h.set('content-type', 'application/json')
    h.delete('content-length')
    if (authorization) h.set('authorization', authorization); else h.delete('authorization')
    return forward(new Request(new URL(path, url), { method: 'POST', headers: h, body, redirect: 'manual' }))
  }
  try {
    if (url.pathname === prefix + '/logout') {
      // Revoke using the cookie even after reload or when a different tab rotated the access token.
      if (valid) {
        const rotated = await send(prefix + '/refresh', JSON.stringify({ refreshToken: token }))
        if (rotated.ok) {
          const value: unknown = await rotated.json()
          const a = (value as { accessToken?: unknown }).accessToken
          if (typeof a === 'string' && TOKEN.test(a)) {
            const revoked = await send(prefix + '/logout', '{}', 'Bearer ' + a)
            if (!revoked.ok && revoked.status !== 401) return json({ error: 'logout_failed' }, 503, expire)
          } else return json({ error: 'logout_failed' }, 503, expire)
        } else if (rotated.status !== 400 && rotated.status !== 401) return json({ error: 'logout_failed' }, 503, expire)
      }
      return json({ ok: true }, 200, expire)
    }
    const isRefresh = url.pathname === prefix + '/refresh'
    if (isRefresh && !valid) return json({ error: 'unauthorized' }, 401, expire)
    const response = isRefresh
      ? await send(url.pathname, JSON.stringify({ refreshToken: token }))
      : await forward(new Request(req, { headers, redirect: 'manual' }))
    if (response.status >= 300 && response.status < 400) return json({ error: 'unexpected_redirect' }, 502)
    if (!response.ok) {
      const h = new Headers(response.headers); h.delete('set-cookie'); h.set('cache-control', 'no-store')
      if (isRefresh && [400, 401].includes(response.status)) h.set('set-cookie', expire)
      return new Response(response.body, { status: response.status, headers: h })
    }
    if (!response.headers.get('content-type')?.includes('application/json')) return json({ error: 'invalid_response' }, 502)
    const result: unknown = await response.json()
    if (!result || typeof result !== 'object' || Array.isArray(result)) return json({ error: 'invalid_response' }, 502)
    const data = result as Record<string, unknown>
    const refresh = data.refreshToken
    if (refresh === undefined) return json(data, response.status)
    if (typeof refresh !== 'string' || !TOKEN.test(refresh) || typeof data.accessToken !== 'string' || !TOKEN.test(data.accessToken)) return json({ error: 'invalid_response' }, 502)
    // Marker is not a credential; raw refresh token never enters browser JavaScript.
    return json({ ...data, refreshToken: WEB_SESSION_MARKER }, response.status, name + '=' + refresh + attrs)
  } catch {
    return json({ error: 'session_unavailable' }, 503, url.pathname === prefix + '/logout' ? expire : undefined)
  }
}
