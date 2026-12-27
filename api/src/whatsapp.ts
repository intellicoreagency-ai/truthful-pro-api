import type { C } from './security'
import type { Env } from './types'

const APP_WEB = 'https://app.truthfulclearance.com/'
const API_WEB = 'https://truthful-pro-api-v2.mrkmallah.workers.dev/'
const FILE_TYPES = new Set(['document', 'image', 'video', 'audio', 'sticker'])

export const whatsappRepliesEnabled = (env: Env) =>
  !!(env.WA_TOKEN && env.WA_PHONE_NUMBER_ID)

function httpsUrl(value: string | undefined, fallback: string): URL {
  try {
    if (value) {
      const url = new URL(value)
      if (url.protocol === 'https:' && !url.username && !url.password) return url
    }
  } catch {
    // Use the official fallback.
  }
  return new URL(fallback)
}

export const whatsappReturnUrl = (env: Env) =>
  new URL('/v1/whatsapp/return', httpsUrl(env.PUBLIC_BASE_URL, API_WEB)).href

/** Public landing page for the link in the WhatsApp reply. Carries no code or session:
 *  sign-in completes in the original app/browser tab that started verification. */
export function whatsappReturnPage(c: C) {
  const app = httpsUrl(c.env.APP_URL, APP_WEB).href
    .replace(/&/g, '&amp;').replace(/"/g, '&quot;')
  return c.html(`<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>العودة إلى تروثفل برو</title>
</head>
<body style="font-family:Arial;text-align:center;margin:15vh 16px">
<main>
  <h1>العودة إلى تروثفل برو</h1>
  <p>إذا بدأت التحقق في التطبيق، افتحه للمتابعة. إذا بدأت في المتصفح، ارجع إلى التبويب الذي بدأت منه.</p>
  <p><a href="truthfulpro://wa-return">افتح التطبيق</a></p>
  <p><a href="${app}">افتح نسخة الويب</a></p>
  <section lang="en" dir="ltr">
    <h2>Return to Truthful PRO</h2>
    <p>If you started verification in your browser, return to the original tab.</p>
    <p><a href="truthfulpro://wa-return">Open the app</a> · <a href="${app}">Open the web app</a></p>
  </section>
</main>
</body>
</html>`)
}

/** Documents sent in WhatsApp chat are never saved or checked: direct the sender to
 *  upload inside their request in the app instead. */
export function whatsappMediaReply(env: Env, type: unknown): string | null {
  if (typeof type !== 'string' || !FILE_TYPES.has(type)) return null
  const app = httpsUrl(env.APP_URL, APP_WEB)
  return `لا نستقبل المستندات في محادثة واتساب. ارفع الملف من داخل طلبك في تروثفل برو.\nDocuments must be uploaded inside your request in Truthful PRO.\n${app.href}`
}

export function queueWhatsAppReply(c: C, to: string, body: string) {
  if (!whatsappRepliesEnabled(c.env)) return
  const graph = (c.env.WA_GRAPH_BASE ?? 'https://graph.facebook.com/v21.0').replace(/\/$/, '')
  const reply = (async () => {
    try {
      const response = await fetch(`${graph}/${c.env.WA_PHONE_NUMBER_ID}/messages`, {
        method: 'POST',
        headers: { authorization: `Bearer ${c.env.WA_TOKEN}`, 'content-type': 'application/json' },
        body: JSON.stringify({ messaging_product: 'whatsapp', to, type: 'text', text: { body } }),
        signal: AbortSignal.timeout(8_000),
      })
      if (!response.ok) console.warn('whatsapp_reply_rejected', response.status)
    } catch {
      console.warn('whatsapp_reply_unavailable')
    }
  })()
  try { c.executionCtx?.waitUntil?.(reply) } catch { /* tests have no executionCtx */ }
}
