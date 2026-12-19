// Does an uploaded file look like the document its slot asks for? A content check on text read from the file (PDF text or OCR).
// It is a match check for the requested type, NOT proof that the document is genuine. Never logs or returns the text itself.
import slotsFile from './slots.generated.json'
import { applicantOf } from './validate'

export type DocType = 'passport' | 'emirates_id' | 'trade_licence' | 'driving_licence' | 'visa' | 'residence' | 'tenancy' | 'moa'
  | 'poa' | 'bank_statement' | 'invoice' | 'photo'
export type MatchStatus = 'match' | 'review' | 'not_checked'
export type Verdict =
  | { status: 'match'; type: DocType }
  | { status: 'mismatch'; detected: DocType }
  | { status: 'unrecognised' } // an identity slot whose file shows no sign of that document (a random photo): refused
  | { status: 'review'; reason: 'unreadable' | 'fields_not_found' | 'inspector_unavailable' | 'photo_not_machine_checked' | 'no_slot' }
  | { status: 'not_checked' }

type SlotDef = { ar: string; en: string; required: boolean }
const SLOTS = slotsFile as { services: Record<string, { actions: Record<string, string[]>; required: Record<string, Record<'resident' | 'visitor', Record<string, number | null>>> }>; slots: Record<string, SlotDef> }

/** Which document types each slot accepts. Slots not listed here are generic (originals to translate, evidence, …): stored without a type check. */
export const SLOT_TYPES: Record<string, DocType[]> = {
  'core-passport': ['passport'], passport: ['passport'], 'amend-passport': ['passport'], 'sponsor-passport': ['passport'],
  'cancel-sponsor-passport': ['passport'], 'cancel-sponsored-passport': ['passport'],
  'core-id': ['emirates_id'], 'sponsor-id': ['emirates_id'], 'sponsored-id': ['emirates_id'],
  // These labels read "ID or passport" / "owner or signatory ID": either is the right document.
  id: ['emirates_id', 'passport'], 'owner-id': ['emirates_id', 'passport'], signatory: ['emirates_id', 'passport'], owners: ['emirates_id', 'passport'],
  identity: ['emirates_id', 'passport'], partners: ['emirates_id', 'passport'],
  'core-licence': ['trade_licence'], trade: ['trade_licence'], licence: ['trade_licence', 'driving_licence'], // RTA uses "licence" for the driving licence
  'core-photo': ['photo'], photo: ['photo'],
  'core-visa': ['visa'], 'support-visit': ['visa'], 'entry-permit': ['visa'],
  // A residence today is shown on the Emirates ID; older ones are a visa page.
  'core-residency': ['residence', 'visa', 'emirates_id'], residency: ['residence', 'visa', 'emirates_id'], 'sponsor-residency': ['residence', 'visa', 'emirates_id'],
  'core-ejari': ['tenancy'], tenancy: ['tenancy'], contract: ['tenancy'],
  'core-moa': ['moa'], 'core-moa-addenda': ['moa'], moa: ['moa'],
  'core-poa': ['poa'], 'core-poa-notarial': ['poa'], poa: ['poa'], authority: ['poa'],
  'core-bank': ['bank_statement'],
  invoice: ['invoice'],
}

export const TYPE_LABEL: Record<DocType, { ar: string; en: string }> = {
  passport: { ar: 'جواز السفر', en: 'passport' }, emirates_id: { ar: 'الهوية الإماراتية', en: 'Emirates ID' },
  trade_licence: { ar: 'الرخصة التجارية', en: 'trade licence' }, driving_licence: { ar: 'رخصة القيادة', en: 'driving licence' },
  visa: { ar: 'التأشيرة', en: 'visa' }, residence: { ar: 'الإقامة', en: 'residence' }, tenancy: { ar: 'عقد الإيجار / إيجاري', en: 'tenancy contract / Ejari' },
  moa: { ar: 'عقد التأسيس', en: 'memorandum of association' }, poa: { ar: 'الوكالة', en: 'power of attorney' },
  bank_statement: { ar: 'كشف الحساب البنكي', en: 'bank statement' }, invoice: { ar: 'فاتورة', en: 'invoice' }, photo: { ar: 'صورة شخصية', en: 'personal photo' },
}

/** The slot belongs to this request: it is one of the documents its service (and transaction, when known) asks for. */
export function slotAllowed(serviceId: string, actionId: unknown, slot: string): boolean {
  const svc = SLOTS.services[serviceId]
  if (!svc) return false
  const lists = typeof actionId === 'string' && svc.actions[actionId] ? [svc.actions[actionId]] : Object.values(svc.actions)
  return lists.some((l) => l.includes(slot))
}
/** Required file slots are resolved from the transaction and applicant, not from upload claims. */
export function requiredFileSlots(serviceId: string, data: { actionId?: unknown; fields?: Record<string, unknown> }, now = new Date()): string[] | null {
  if (typeof data.actionId !== 'string') return null
  const action = SLOTS.services[serviceId]?.required[data.actionId]
  if (!action) return null
  const requirements = action[applicantOf(data) ?? 'resident']
  const dob = data.fields?.['applicant-dob']
  const date = typeof dob === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dob) ? new Date(dob + 'T00:00:00Z') : null
  const validDate = date && Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === dob && date <= now
  const age = validDate ? now.getUTCFullYear() - date.getUTCFullYear()
    - Number(now.toISOString().slice(5, 10) < date.toISOString().slice(5, 10)) : null
  return Object.entries(requirements).filter(([, minimum]) => minimum === null || age === null || age >= minimum).map(([slot]) => slot)
}
export const slotLabel = (slot: string): { ar: string; en: string } | null => SLOTS.slots[slot] ? { ar: SLOTS.slots[slot].ar, en: SLOTS.slots[slot].en } : null

/** Staff ask for a missing document by its name: infer the slot from the words so the same rule applies to the replacement. */
export function slotFromLabel(labelAr: string, labelEn: string): string | null {
  const t = normalize(`${labelAr} ${labelEn}`)
  const has = (...w: string[]) => w.some((x) => t.includes(normalize(x)))
  if (has('passport', 'جواز')) return 'core-passport'
  if (has('emirates id', 'identity card', 'الهوية', 'هوية')) return 'core-id'
  if (has('trade licen', 'رخصة تجارية', 'الرخصة التجارية')) return 'core-licence'
  if (has('photo', 'صورة شخصية')) return 'core-photo'
  if (has('entry permit', 'visa', 'تأشيرة', 'التأشيرة', 'إذن الدخول', 'اذن الدخول')) return 'core-visa'
  if (has('residence', 'residency', 'إقامة', 'الإقامة')) return 'core-residency'
  if (has('ejari', 'tenancy', 'إيجاري', 'ايجاري', 'عقد الإيجار', 'عقد الايجار')) return 'core-ejari'
  if (has('memorandum', 'moa', 'عقد التأسيس', 'عقد التاسيس')) return 'core-moa'
  if (has('power of attorney', 'وكالة')) return 'core-poa'
  if (has('bank statement', 'كشف حساب')) return 'core-bank'
  return null
}

/** Upper-case Latin, plain Arabic letters (no diacritics, one alef / ya / ta-marbuta form), single spaces. */
export function normalize(s: string): string {
  return s.normalize('NFKC').toUpperCase()
    .replace(/[ً-ٰٟـ]/g, '').replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
    .replace(/[^\S\n]+/g, ' ').trim()
}

// ---------- evidence per type ----------
const MRZ_W = [7, 3, 1]
const mrzDigit = (s: string) => String([...s].reduce((sum, ch, i) => {
  const v = ch === '<' ? 0 : /\d/.test(ch) ? Number(ch) : ch.charCodeAt(0) - 55
  return sum + v * (MRZ_W[i % 3] ?? 1)
}, 0) % 10)

/** Passport MRZ (TD3: two lines of 44, first starts with P). Strong evidence when a check digit matches. */
function passportMrz(lines: string[]): 'strong' | 'weak' | null {
  for (let i = 0; i < lines.length - 1; i++) {
    const a = (lines[i] ?? '').replace(/\s/g, ''), b = (lines[i + 1] ?? '').replace(/\s/g, '')
    if (/^P[A-Z<][A-Z<]{3}[A-Z<]{20,}/.test(a) && /^[A-Z0-9<]{30,46}$/.test(b)) {
      const num = b.slice(0, 9), cd = b.charAt(9), dob = b.slice(13, 19), dcd = b.charAt(19)
      return (cd === mrzDigit(num) || dcd === mrzDigit(dob)) ? 'strong' : 'weak'
    }
  }
  return null
}
/** ID-card MRZ (TD1: three lines of 30, first starts with I/A/C, UAE = ARE). */
const idMrz = (t: string) => /(^|\n)\s*I[A-Z<]ARE[A-Z0-9<]{10,}/.test(t)
const visaMrz = (t: string) => /(^|\n)\s*V[A-Z<][A-Z<]{3}[A-Z<]{20,}/.test(t)
const EID_NO = /784[\s-]?\d{4}[\s-]?\d{7}[\s-]?\d/

type Score = Record<DocType, number>
/** Points per type from the text. 0 = no sign; 3+ = clear. Words are checked in normalized form (Arabic and English). */
export function scoreTypes(raw: string): Score {
  const t = normalize(raw), lines = t.split('\n')
  const count = (words: string[]) => words.reduce((n, w) => n + (t.includes(normalize(w)) ? 1 : 0), 0)
  const s = {} as Score
  const pm = passportMrz(lines)
  s.passport = (pm === 'strong' ? 4 : pm === 'weak' ? 2 : 0) + count(['PASSPORT', 'جواز سفر', 'جواز السفر', 'PASSPORT NO', 'DATE OF EXPIRY', 'PLACE OF BIRTH', 'COUNTRY CODE'])
  s.emirates_id = (EID_NO.test(t) ? 3 : 0) + (idMrz(t) ? 3 : 0) + count(['IDENTITY CARD', 'ID NUMBER', 'بطاقه هويه', 'رقم الهويه', 'FEDERAL AUTHORITY FOR IDENTITY'])
  s.trade_licence = count(['TRADE LICENSE', 'TRADE LICENCE', 'COMMERCIAL LICENSE', 'رخصه تجاريه', 'الرخصه التجاريه', 'DEPARTMENT OF ECONOMY', 'دائره الاقتصاد', 'LICENSE NO', 'رقم الرخصه', 'LEGAL FORM', 'الشكل القانوني'])
  s.driving_licence = count(['DRIVING LICENSE', 'DRIVING LICENCE', 'رخصه قياده', 'رخصه القياده', 'TRAFFIC CODE', 'LICENSING AUTHORITY'])
  s.visa = (visaMrz(t) ? 3 : 0) + count(['ENTRY PERMIT', 'اذن دخول', 'VISIT VISA', 'تاشيره', 'تاشيره زياره', 'UID NO', 'FILE NO', 'VALID UNTIL'])
  s.residence = count(['RESIDENCE PERMIT', 'RESIDENCE VISA', 'اقامه', 'تصريح اقامه', 'SPONSOR', 'الكفيل'])
  s.tenancy = count(['EJARI', 'ايجاري', 'TENANCY CONTRACT', 'عقد ايجار', 'LANDLORD', 'TENANT', 'المؤجر', 'المستاجر', 'ANNUAL RENT'])
  s.moa = count(['MEMORANDUM OF ASSOCIATION', 'ARTICLES OF ASSOCIATION', 'عقد التاسيس', 'SHAREHOLDERS', 'الشركاء', 'SHARE CAPITAL', 'راس المال'])
  s.poa = count(['POWER OF ATTORNEY', 'وكاله', 'NOTARY PUBLIC', 'كاتب العدل', 'ATTORNEY', 'الوكيل', 'الموكل'])
  s.bank_statement = count(['STATEMENT OF ACCOUNT', 'ACCOUNT STATEMENT', 'كشف حساب', 'IBAN', 'OPENING BALANCE', 'CLOSING BALANCE', 'الرصيد'])
  s.invoice = count(['INVOICE', 'فاتوره', 'TAX INVOICE', 'فاتوره ضريبيه', 'SUBTOTAL', 'AMOUNT DUE', 'TOTAL DUE', 'BILL TO', 'VAT', 'TRN'])
  s.photo = 0
  return s
}

const CLEAR = 3, SOME = 2
/** Decide for a slot from the text read out of the file. `text === null`: no reading was possible. */
export function decide(slot: string | null, text: string | null, isImage: boolean): Verdict {
  if (!slot) return { status: 'review', reason: 'no_slot' }
  const want = SLOT_TYPES[slot]
  if (!want) return { status: 'not_checked' }
  if (text === null) return { status: 'review', reason: 'inspector_unavailable' }
  const words = normalize(text).split(/\s+/).filter((w) => w.length > 1).length
  const score = scoreTypes(text)
  const [bestType, bestScore] = (Object.entries(score) as [DocType, number][]).sort((a, b) => b[1] - a[1])[0] ?? ['photo', 0]
  const own = Math.max(...want.map((w) => score[w]))
  if (want.includes('photo')) {
    // A photo has (almost) no text. A clear other document in the photo slot is a mismatch; otherwise a person looks at it.
    if (bestScore >= CLEAR) return { status: 'mismatch', detected: bestType }
    if (!isImage) return { status: 'review', reason: 'fields_not_found' }
    return { status: 'review', reason: 'photo_not_machine_checked' }
  }
  const ownType = want.find((w) => score[w] === own) as DocType
  if (own >= CLEAR && own >= bestScore - 1) return { status: 'match', type: ownType }
  // Clearly another document, with no real sign of the requested one: refuse.
  if (bestScore >= CLEAR && !want.includes(bestType) && own < SOME) return { status: 'mismatch', detected: bestType }
  // Owner, 11 Dec 2026: a passport or Emirates ID slot takes only a passport or an ID. A file read with no sign of one
  // (a random photo, a blank page, a different paper) is refused and the customer is asked for a clear copy.
  if (own < SOME && want.some((w) => w === 'passport' || w === 'emirates_id')) return { status: 'unrecognised' }
  if (words < 8) return { status: 'review', reason: 'unreadable' }
  return { status: 'review', reason: 'fields_not_found' }
}

const expiryChecked = new Set<DocType>(['passport', 'emirates_id', 'trade_licence', 'driving_licence', 'visa', 'residence'])
const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']

/** Read an explicitly labelled, unambiguous expiry date. Missing or conflicting dates need manual review. */
export function documentExpiry(type: DocType, text: string | null, today = new Date()): 'not_applicable' | 'current' | 'expired' | 'review' {
  if (!expiryChecked.has(type)) return 'not_applicable'
  const dates = new Set<string>()
  for (const line of (text ?? '').split(/\r?\n/)) {
    const label = /(?:date of expi(?:ry|ration)|expiry date|expiration date|valid until|تاريخ (?:الانتهاء|انتهاء الصلاحية)|صالح حتى)\s*[:：]?\s*(.*)/i.exec(line)
    if (!label) continue
    const value = label[1]!.trim().replace(/[٠-٩۰-۹]/g, digit => String(digit.charCodeAt(0) - (digit >= "۰" ? 0x06f0 : 0x0660)))
    const iso = /^(\d{4})[-/.](\d{2})[-/.](\d{2})(?!\d)/.exec(value)
    const alpha = /^(\d{1,2})[ .-]+([a-z]{3})[ .-]+(\d{4})(?!\d)/i.exec(value)
    const numeric = /^(\d{2})[/.-](\d{2})[/.-](\d{4})(?!\d)/.exec(value)
    let year = '', month = '', day = ''
    if (iso) [, year, month, day] = iso as unknown as [string, string, string, string]
    else if (alpha) {
      day = alpha[1]!.padStart(2, '0')
      month = String(months.indexOf(alpha[2]!.toUpperCase()) + 1).padStart(2, '0')
      year = alpha[3]!
    } else if (numeric && Number(numeric[1]) > 12) {
      day = numeric[1]!
      month = numeric[2]!
      year = numeric[3]!
    } else return 'review'
    const stamp = `${year}-${month}-${day}`
    const parsed = new Date(stamp + 'T00:00:00Z')
    if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== stamp) return 'review'
    dates.add(stamp)
  }
  if (dates.size !== 1) return 'review'
  return [...dates][0]! < today.toISOString().slice(0, 10) ? 'expired' : 'current'
}
