export const MAX_FILE_BYTES = 5 * 1024 * 1024
export const MAX_JSON_BYTES = 32 * 1024
export const MAX_FILES_PER_REQUEST = 20

/** Only the placeholder 0500000000 is a dummy number. Repeated-digit mobiles such as 0588888888 are
 *  real and must be accepted (mirrors mobile/src/auth/phone.ts isDummyNumber). Accepts the local part
 *  (500000000), the local form (0500000000) or E.164 (+971500000000). */
export const isDummyNumber = (s: string) => s === '500000000' || s === '0500000000' || s === '+971500000000'

/** E.164 only. Accepts +9715XXXXXXXX (UAE mobile) and other international numbers. */
export function normalizePhone(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const s = raw.replace(/[\s\-()]/g, '')
  if (!/^\+[1-9]\d{7,14}$/.test(s)) return null
  if (s.startsWith('+971') && !/^\+9715\d{8}$/.test(s)) return null // UAE mobile numbers only
  if (isDummyNumber(s)) return null
  return s
}

export type FileKind = { mime: 'application/pdf' | 'image/jpeg' | 'image/png'; ext: string }
export function sniffFile(b: Uint8Array): FileKind | null {
  if (b.length >= 5 && b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46 && b[4] === 0x2d) return { mime: 'application/pdf', ext: 'pdf' }
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { mime: 'image/jpeg', ext: 'jpg' }
  if (b.length >= 8 && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((v, i) => b[i] === v)) return { mime: 'image/png', ext: 'png' }
  return null
}

/** Decode a percent-encoded header (x-file-name / x-file-label). A malformed escape
 *  (e.g. "100%.pdf") must never throw: fall back to the raw value, which safeFileName
 *  then sanitises. Callers decode BEFORE storing anything, so a bad name can never
 *  leave an orphaned object behind. */
export function decodeHeader(raw: string | null | undefined): string | null {
  if (!raw) return null
  try { return decodeURIComponent(raw) } catch { return raw }
}

/** Strip path parts, control and bidi-override characters; cap the length. */
export function safeFileName(raw: string | null | undefined, fallbackExt: string): string {
  let n = (raw ?? '').split(/[\\/]/).pop() ?? ''
  n = n.replace(/[\u0000-\u001f\u007f‪-‮⁦-⁩"<>:*?|]/g, '').trim().slice(0, 120)
  return n && n !== '.' && n !== '..' ? n : `document.${fallbackExt}`
}

export const REQUEST_STATUSES = ['draft', 'submitted', 'review', 'needs_documents', 'ready_for_authority', 'authority', 'decision', 'completed', 'cancelled', 'rejected'] as const
/** The applicant's residency in the request form: only these two values, or none (= not stated). */
export const APPLICANT_STATUSES = ['resident', 'visitor'] as const
export type ApplicantStatus = (typeof APPLICANT_STATUSES)[number]
export const applicantOf = (data: unknown): ApplicantStatus | null => {
  const v = (data as { fields?: Record<string, unknown> } | null)?.fields?.['applicant-status']
  return v === 'resident' || v === 'visitor' ? v : null
}
/** False when the request data carries an applicant status other than resident / visitor. */
export const applicantValid = (data: unknown) => {
  const v = (data as { fields?: Record<string, unknown> } | null)?.fields?.['applicant-status']
  return v === undefined || v === null || v === '' || v === 'resident' || v === 'visitor'
}
export const isUuid = (s: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(s)
export const isServiceId = (s: unknown): s is string => typeof s === 'string' && /^[a-z0-9][a-z0-9-]{1,63}$/.test(s)

/** Campaign tag from the client (first-touch source for KPIs): only short [a-z0-9_.:-] tags survive; anything else becomes "direct". */
export function cleanAttribution<T extends object>(data: T): T {
  const tag = (v: unknown) => (typeof v === 'string' && /^[a-z0-9_.:-]{1,40}$/.test(v) ? v : undefined)
  const a = (data as { attribution?: { source?: unknown; campaign?: unknown } }).attribution
  const source = tag(a?.source) ?? 'direct', campaign = tag(a?.campaign)
  return { ...data, attribution: { source, ...(campaign ? { campaign } : {}) } }
}

/** Plain-text fields (names, form values): strip markup brackets, control and bidi-override
 *  characters so stored text can never become HTML/script wherever it is later rendered. */
export function cleanText(raw: unknown, max = 200): string {
  return typeof raw === 'string' ? raw.replace(/[<>\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim().slice(0, max) : ''
}
/** Recursively clean every string in request form data before it is stored. */
export function sanitizeData<T>(v: T): T {
  if (typeof v === 'string') return cleanText(v, 20000) as T
  if (Array.isArray(v)) return v.slice(0, 100).map(sanitizeData) as T
  if (v && typeof v === 'object') {
    const o: Record<string, unknown> = {}
    for (const [k, val] of Object.entries(v as Record<string, unknown>).slice(0, 200)) o[cleanText(k, 80)] = sanitizeData(val)
    return o as T
  }
  return v
}
