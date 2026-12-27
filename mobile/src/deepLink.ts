/**
 * Email deep links (api/src/emailJourney.ts buildJourneyParams): buttons land on
 * https://app.truthfulclearance.com/?request=…&documents=1 etc. This parser turns those
 * query params into an in-app target; App.tsx applies it after sign-in (and after the
 * first sync, so a server request id can be matched to the local record). Unknown or
 * malformed params return null and the app simply opens where it normally would.
 * Pure module (no platform imports) so it is unit-tested in Node.
 */
export type DeepLinkSection = 'detail' | 'documents' | 'finance' | 'review' | 'renewal' | 'followup' | 'checklist'
export type DeepLinkTarget =
  | { page: 'services'; audience: 'business' | 'individual' | 'visitor' }
  | { page: 'newrequest' }
  | { page: 'requests'; requestId?: string; invoiceId?: string; section: DeepLinkSection; kind: 'request' | 'invoice' | 'draft' | 'appointment' | 'inquiry' | 'consultation' | 'list' }
  | { page: 'profile' }
  | { page: 'home' }

const id = (v: string | null): string | undefined =>
  v && /^[A-Za-z0-9._:-]{1,80}$/.test(v.trim()) ? v.trim() : undefined
const flag = (p: URLSearchParams, k: string) => { const v = p.get(k); return v !== null && v !== '0' && v !== '' }

export function parseDeepLink(url: string | null | undefined): DeepLinkTarget | null {
  if (!url) return null
  const q = url.split('#')[0]!.split('?')[1]
  // Path form (truthfulpro://request/<id>) as a defensive extra; email links use the query form.
  if (!q) {
    const m = /\/(request|invoice|draft)\/([A-Za-z0-9._:-]{1,80})/.exec(url)
    if (m) return { page: 'requests', requestId: m[2], section: 'detail', kind: m[1] as 'request' | 'invoice' | 'draft' }
    return null
  }
  const p = new URLSearchParams(q)
  const requestId = id(p.get('request'))
  const section: DeepLinkSection = flag(p, 'documents') || (flag(p, 'checklist') && !requestId) ? 'documents'
    : flag(p, 'quote') ? 'finance'
    : flag(p, 'review') ? 'review'
    : flag(p, 'renewal') ? 'renewal'
    : p.has('followup') ? 'followup'
    : flag(p, 'checklist') ? 'checklist'
    : 'detail'
  const invoiceId = id(p.get('invoice'))
  if (invoiceId) return { page: 'requests', requestId, invoiceId, section: 'finance', kind: 'invoice' }
  if (requestId) return { page: 'requests', requestId, section, kind: 'request' }
  const draftId = id(p.get('draft'))
  if (draftId) return { page: 'requests', requestId: draftId, section: 'detail', kind: 'draft' }
  // No dedicated appointment/inquiry/consultation screens exist: open the matching request
  // when the id is one, otherwise the account/support screen (App.tsx decides).
  for (const kind of ['appointment', 'inquiry', 'consultation'] as const) {
    if (p.has(kind)) return { page: 'requests', requestId: id(p.get(kind)), section: 'detail', kind }
  }
  if (flag(p, 'new')) return { page: 'newrequest' }
  const services = p.get('services')
  if (services !== null) {
    return { page: 'services', audience: services === 'companies' || services === 'business' ? 'business' : services === 'visitors' || services === 'visitor' ? 'visitor' : 'individual' }
  }
  if (flag(p, 'documents') || flag(p, 'review') || flag(p, 'renewal') || p.has('followup') || flag(p, 'checklist') || flag(p, 'quote'))
    return { page: 'requests', section, kind: 'list' }
  if (flag(p, 'booking') || flag(p, 'profile') || flag(p, 'account')) return { page: 'profile' }
  return null
}
