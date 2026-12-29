// Does an uploaded file look like the document its slot asks for? A content check on text read from the file (PDF text or OCR).
// It is a match check for the requested type, NOT proof that the document is genuine. Never logs or returns the text itself.
import slotsFile from './slots.generated.json'
import { applicantOf } from './validate'
import { canonicalActionId } from './actionAliases'

export type DocType = 'passport' | 'emirates_id' | 'trade_licence' | 'driving_licence' | 'visa' | 'residence' | 'tenancy' | 'moa'
  | 'poa' | 'bank_statement' | 'invoice' | 'photo'
  | 'employment' | 'work_permit' | 'police_clearance' | 'establishment_card' | 'academic' | 'birth' | 'marriage' | 'medical'
  | 'vehicle' | 'court' | 'customs' | 'ticket' | 'noc' | 'fine_letter' | 'mohre_form' | 'audit'
  | 'approval' | 'resolution' | 'application_form' | 'business_plan' | 'address_proof' | 'ehs_approval' | 'national_id' | 'title_deed' | 'cancellation' | 'payroll' | 'sale_agreement' | 'payment_voucher' | 'legal_translation'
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
  // Owner, 22 Dec 2026: every typed document is recognised, not only identity papers. Slots left out below (originals to translate or notarise, evidence, "other") stay generic.
  'bank-statement': ['bank_statement'], lease: ['tenancy'], ejari: ['tenancy'], visa: ['visa'], 'employee-id': ['emirates_id'], renewal: ['residence', 'visa', 'emirates_id'],
  employment: ['employment'], offer: ['employment'], 'employment-contract': ['employment'], 'sponsor-contract': ['employment'],
  permit: ['work_permit'], 'police-clearance': ['police_clearance'], 'establishment-card': ['establishment_card'], 'icp-card': ['establishment_card'], establishment: ['establishment_card'],
  certificate: ['academic'], degree: ['academic'], birth: ['birth'], 'newborn-birth': ['birth'], marriage: ['marriage'], medical: ['medical'],
  vehicle: ['vehicle'], notice: ['court'], declaration: ['customs'], shipment: ['customs'], ticket: ['ticket'], 'company-noc': ['noc'], 'fine-letter': ['fine_letter'],
  'cancel-form': ['mohre_form'], audit: ['audit'],
  // Owner, 25 Dec 2026: the instant slot check covers every named document, initial approvals included.
  // Only truly generic slots (other/extra/evidence/support, originals to translate or notarise, case contracts, bank-specific papers) stay unchecked.
  activity: ['approval', 'noc'], approval: ['poa', 'approval'], resolution: ['resolution'],
  'pro-licence': ['trade_licence'], 'home-id': ['national_id'], 'mb-number': ['work_permit'],
  property: ['title_deed'], owner: ['title_deed', 'emirates_id', 'passport', 'trade_licence'],
  cancellation: ['cancellation', 'mohre_form'], 'cancel-proof': ['cancellation', 'mohre_form', 'residence', 'visa'],
  'support-cancel': ['cancellation', 'mohre_form', 'residence', 'visa'],
  payroll: ['payroll'], sale: ['sale_agreement', 'moa'], profession: ['noc', 'employment'],
  voucher: ['payment_voucher'], translation: ['legal_translation'],
  // Free-zone set-up documents (owner, 29 Dec 2026).
  'application-form': ['application_form'], 'business-plan': ['business_plan'], 'business-summary': ['business_plan'],
  'feasibility-study': ['business_plan'], 'address-proof': ['address_proof', 'tenancy', 'bank_statement'],
  'ehs-approval': ['ehs_approval', 'approval'], 'founding-resolution': ['resolution'], noc: ['noc'],
}

export const TYPE_LABEL: Record<DocType, { ar: string; en: string }> = {
  passport: { ar: 'جواز السفر', en: 'passport' }, emirates_id: { ar: 'الهوية الإماراتية', en: 'Emirates ID' },
  trade_licence: { ar: 'الرخصة التجارية', en: 'trade licence' }, driving_licence: { ar: 'رخصة القيادة', en: 'driving licence' },
  visa: { ar: 'التأشيرة', en: 'visa' }, residence: { ar: 'الإقامة', en: 'residence' }, tenancy: { ar: 'عقد الإيجار / إيجاري', en: 'tenancy contract / Ejari' },
  moa: { ar: 'عقد التأسيس', en: 'memorandum of association' }, poa: { ar: 'الوكالة', en: 'power of attorney' },
  bank_statement: { ar: 'كشف الحساب البنكي', en: 'bank statement' }, invoice: { ar: 'فاتورة', en: 'invoice' }, photo: { ar: 'صورة شخصية', en: 'personal photo' },
  employment: { ar: 'عقد العمل أو عرض العمل', en: 'employment contract or job offer' }, work_permit: { ar: 'تصريح العمل', en: 'work permit' },
  police_clearance: { ar: 'شهادة حسن السيرة والسلوك', en: 'police clearance certificate' }, establishment_card: { ar: 'بطاقة المنشأة', en: 'establishment card' },
  academic: { ar: 'الشهادة الدراسية', en: 'academic certificate' }, birth: { ar: 'شهادة الميلاد', en: 'birth certificate' }, marriage: { ar: 'عقد الزواج', en: 'marriage certificate' },
  medical: { ar: 'شهادة اللياقة الطبية', en: 'medical fitness certificate' }, vehicle: { ar: 'ملكية المركبة', en: 'vehicle registration' }, court: { ar: 'إشعار المحكمة', en: 'court notice' },
  customs: { ar: 'مستند الجمارك أو الشحنة', en: 'customs or shipment document' }, ticket: { ar: 'تذكرة السفر', en: 'flight ticket' }, noc: { ar: 'رسالة عدم الممانعة', en: 'no-objection letter' },
  fine_letter: { ar: 'خطاب المخالفة', en: 'fine letter' }, mohre_form: { ar: 'نموذج الوزارة', en: 'ministry form' }, audit: { ar: 'تقرير مدقق الحسابات', en: 'auditor\'s report' },
  approval: { ar: 'الموافقة المبدئية أو موافقة الجهة', en: 'initial or authority approval' }, resolution: { ar: 'قرار الشركاء', en: 'shareholders resolution' },
  national_id: { ar: 'الهوية الوطنية', en: 'national ID' }, title_deed: { ar: 'سند الملكية', en: 'title deed' },
  cancellation: { ar: 'مستند الإلغاء أو التصفية', en: 'cancellation or liquidation document' }, payroll: { ar: 'مستند الرواتب', en: 'payroll document' },
  sale_agreement: { ar: 'عقد البيع أو التنازل', en: 'sale or transfer agreement' }, payment_voucher: { ar: 'إذن الدفع', en: 'payment voucher' },
  legal_translation: { ar: 'الترجمة القانونية', en: 'legal translation' },
  application_form: { ar: 'نموذج طلب التأسيس', en: 'company formation application form' },
  business_plan: { ar: 'خطة العمل أو دراسة الجدوى', en: 'business plan or feasibility study' },
  address_proof: { ar: 'إثبات العنوان', en: 'proof of address' },
  ehs_approval: { ar: 'موافقة البيئة والصحة والسلامة', en: 'EHS approval' },
}

/** The slot belongs to this request: it is one of the documents its service (and transaction, when known) asks for. */
export function slotAllowed(serviceId: string, actionId: unknown, slot: string): boolean {
  const svc = SLOTS.services[serviceId]
  if (!svc) return false
  const canonical = canonicalActionId(serviceId, actionId)
  const lists = typeof canonical === 'string' && svc.actions[canonical] ? [svc.actions[canonical]] : Object.values(svc.actions)
  return lists.some((l) => l.includes(slot))
}
/** Required file slots are resolved from the transaction and applicant, not from upload claims. */
export function requiredFileSlots(serviceId: string, data: { actionId?: unknown; fields?: Record<string, unknown> }, now = new Date()): string[] | null {
  if (typeof data.actionId !== 'string') return null
  const action = SLOTS.services[serviceId]?.required[canonicalActionId(serviceId, data.actionId) as string]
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
  if (has('police clearance', 'good conduct', 'حسن السيرة', 'حسن السيره')) return 'police-clearance'
  if (has('no objection', 'noc', 'عدم ممانعة', 'عدم ممانعه')) return 'company-noc'
  if (has('establishment card', 'بطاقة المنشأة', 'بطاقه المنشاه')) return 'establishment-card'
  if (has('birth certificate', 'شهادة ميلاد', 'شهاده ميلاد')) return 'birth'
  if (has('marriage', 'عقد الزواج', 'شهادة زواج')) return 'marriage'
  if (has('flight ticket', 'تذكرة سفر', 'تذكره سفر')) return 'ticket'
  if (has('initial approval', 'موافقة مبدئية', 'موافقه مبدئيه', 'activity approval', 'موافقة الجهة')) return 'activity'
  if (has('employment contract', 'labour contract', 'labor contract', 'job offer', 'عقد عمل', 'عرض عمل')) return 'employment'
  if (has('work permit', 'تصريح عمل', 'تصريح العمل')) return 'permit'
  if (has('shareholders resolution', 'board resolution', 'قرار الشركاء', 'قرار مجلس')) return 'resolution'
  if (has('title deed', 'سند ملكية', 'سند الملكية')) return 'property'
  if (has('national id', 'الهوية الوطنية', 'هوية وطنية')) return 'home-id'
  if (has('legal translation', 'ترجمة قانونية', 'الترجمة القانونية')) return 'translation'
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
  // Short Latin words (FINE, NOC, PNR, ICP…) must stand alone, or "defined" would count as "fine".
  const has = (w: string) => { const n = normalize(w); return /^[A-Z0-9]{1,5}$/.test(n) ? new RegExp(`(^|[^A-Z0-9])${n}([^A-Z0-9]|$)`).test(t) : t.includes(n) }
  const count = (words: string[]) => words.reduce((n, w) => n + (has(w) ? 1 : 0), 0)
  const s = {} as Score
  const pm = passportMrz(lines)
  s.passport = (pm === 'strong' ? 4 : pm === 'weak' ? 2 : 0) + count(['PASSPORT', 'جواز سفر', 'جواز السفر', 'PASSPORT NO', 'DATE OF EXPIRY', 'PLACE OF BIRTH', 'COUNTRY CODE'])
  s.emirates_id = (EID_NO.test(t) ? 3 : 0) + (idMrz(t) ? 3 : 0) + count(['IDENTITY CARD', 'ID NUMBER', 'بطاقه هويه', 'رقم الهويه', 'FEDERAL AUTHORITY FOR IDENTITY', 'CARD NUMBER', 'ISSUING DATE', 'ISSUING PLACE', 'رقم البطاقه', 'تاريخ الاصدار', 'UNITED ARAB EMIRATES RESIDENT'])
  s.trade_licence = count(['TRADE LICENSE', 'TRADE LICENCE', 'COMMERCIAL LICENSE', 'رخصه تجاريه', 'الرخصه التجاريه', 'DEPARTMENT OF ECONOMY', 'دائره الاقتصاد', 'LICENSE NO', 'رقم الرخصه', 'LEGAL FORM', 'الشكل القانوني', 'GOVERNMENT OF DUBAI', 'BUSINESS LICENSE', 'BUSINESS LICENCE', 'COMMERCIAL LICENCE', 'ABU DHABI DEPARTMENT OF ECONOMIC DEVELOPMENT', 'TAMM', 'SHARJAH ECONOMIC DEVELOPMENT', 'AJMAN DEPARTMENT OF ECONOMIC DEVELOPMENT', 'FREE ZONE', 'DMCC', 'JAFZA', 'IFZA', 'RAKEZ', 'DIFC', 'ADGM', 'MEYDAN', 'SHAMS', 'دائره التنميه الاقتصاديه', 'حكومه دبي', 'رخصه مهنيه', 'رخصه صناعيه', 'المنطقه الحره', 'الاسم التجاري', 'الانشطه', 'PROFESSIONAL LICENSE', 'PROFESSIONAL LICENCE', 'ترخيص مهني', 'الترخيص المهني', 'COMMERCIAL REGISTER', 'السجل التجاري'])
  s.driving_licence = count(['DRIVING LICENSE', 'DRIVING LICENCE', 'رخصه قياده', 'رخصه القياده', 'TRAFFIC CODE', 'LICENSING AUTHORITY'])
  s.visa = (visaMrz(t) ? 3 : 0) + count(['ENTRY PERMIT', 'اذن دخول', 'VISIT VISA', 'تاشيره', 'تاشيره زياره', 'UID NO', 'FILE NO', 'VALID UNTIL'])
  s.residence = count(['RESIDENCE PERMIT', 'RESIDENCE VISA', 'اقامه', 'تصريح اقامه', 'SPONSOR', 'الكفيل'])
  s.tenancy = count(['EJARI', 'ايجاري', 'TENANCY CONTRACT', 'عقد ايجار', 'LANDLORD', 'TENANT', 'المؤجر', 'المستاجر', 'ANNUAL RENT', 'E-CONTRACT REGISTRATION', 'REGISTRATION CERTIFICATE', 'TAWTHEEQ', 'توثيق', 'TASDEEQ', 'DUBAI LAND DEPARTMENT', 'دائره الاراضي والاملاك', 'LESSOR', 'LESSEE', 'PREMISES NO', 'PROPERTY USAGE', 'CONTRACT PERIOD', 'SECURITY DEPOSIT', 'PLOT NO', 'MAKANI', 'عقد الايجار الموحد', 'مده العقد', 'قيمه الايجار'])
  s.moa = count(['MEMORANDUM OF ASSOCIATION', 'ARTICLES OF ASSOCIATION', 'عقد التاسيس', 'SHAREHOLDERS', 'الشركاء', 'SHARE CAPITAL', 'راس المال'])
  s.poa = count(['POWER OF ATTORNEY', 'وكاله', 'AUTHORIZATION LETTER', 'خطاب تفويض', 'تفويض', 'NOTARY PUBLIC', 'كاتب العدل', 'ATTORNEY', 'الوكيل', 'الموكل'])
  s.bank_statement = count(['STATEMENT OF ACCOUNT', 'ACCOUNT STATEMENT', 'كشف حساب', 'IBAN', 'OPENING BALANCE', 'CLOSING BALANCE', 'الرصيد'])
  s.invoice = count(['INVOICE', 'فاتوره', 'TAX INVOICE', 'فاتوره ضريبيه', 'SUBTOTAL', 'AMOUNT DUE', 'TOTAL DUE', 'BILL TO', 'VAT', 'TRN'])
  s.employment = count(['EMPLOYMENT CONTRACT', 'JOB OFFER', 'OFFER OF EMPLOYMENT', 'LABOUR CONTRACT', 'LABOR CONTRACT', 'عقد عمل', 'عرض عمل', 'العرض الوظيفي', 'BASIC SALARY', 'SALARY', 'الراتب', 'EMPLOYER', 'EMPLOYEE', 'صاحب العمل', 'العامل', 'PROBATION', 'عقد العمل الموحد', 'TASHEEL', 'تسهيل', 'MINISTRY OF HUMAN RESOURCES', 'MOHRE', 'وزاره الموارد'])
  s.work_permit = count(['WORK PERMIT', 'تصريح عمل', 'تصريح العمل', 'LABOUR CARD', 'LABOR CARD', 'MB NUMBER', 'PERSON CODE', 'JOB TITLE', 'MOHRE', 'MINISTRY OF HUMAN RESOURCES', 'وزاره الموارد', 'PERMIT NO', 'بطاقه عمل', 'رقم تصريح العمل', 'TEMPORARY WORK PERMIT'])
  s.police_clearance = count(['POLICE CLEARANCE', 'GOOD CONDUCT', 'CERTIFICATE OF GOOD CONDUCT', 'حسن السيره', 'شهاده حسن', 'CRIMINAL RECORD', 'NO CRIMINAL', 'سجل جنائي', 'POLICE', 'الشرطه'])
  s.establishment_card = count(['ESTABLISHMENT CARD', 'بطاقه المنشاه', 'بطاقه منشاه', 'ESTABLISHMENT NO', 'رقم المنشاه', 'COMPANY CODE', 'رمز المنشاه', 'MINISTRY OF HUMAN RESOURCES', 'وزاره الموارد', 'FEDERAL AUTHORITY', 'ICP', 'ESTABLISHMENT'])
  s.academic = count(['CERTIFICATE', 'DEGREE', 'BACHELOR', 'MASTER', 'DIPLOMA', 'UNIVERSITY', 'COLLEGE', 'GRADUATION', 'شهاده', 'جامعه', 'بكالوريوس', 'ماجستير', 'دبلوم', 'كليه', 'يشهد'])
  s.birth = count(['BIRTH CERTIFICATE', 'CERTIFICATE OF BIRTH', 'NOTIFICATION OF BIRTH', 'شهاده ميلاد', 'شهاده الميلاد', 'DATE OF BIRTH', 'PLACE OF BIRTH', 'FATHER', 'MOTHER', 'الاب', 'الام', 'مولود', 'NEWBORN', 'MINISTRY OF HEALTH AND PREVENTION', 'وزاره الصحه ووقايه المجتمع', 'DUBAI HEALTH', 'DEPARTMENT OF HEALTH', 'BIRTH REGISTRATION', 'اشعار ولاده', 'ولاده', 'HOSPITAL', 'المستشفي'])
  s.marriage = count(['MARRIAGE CERTIFICATE', 'MARRIAGE CONTRACT', 'CERTIFICATE OF MARRIAGE', 'عقد زواج', 'عقد الزواج', 'شهاده زواج', 'HUSBAND', 'WIFE', 'الزوج', 'الزوجه', 'SPOUSE'])
  s.medical = count(['MEDICAL FITNESS', 'FITNESS CERTIFICATE', 'MEDICAL EXAMINATION', 'لياقه طبيه', 'فحص طبي', 'الفحص الطبي', 'MEDICALLY FIT', 'FIT FOR', 'HEALTH AUTHORITY', 'وزاره الصحه', 'HIV', 'X-RAY', 'CHEST'])
  s.vehicle = count(['VEHICLE REGISTRATION', 'MULKIYA', 'ملكيه مركبه', 'ملكيه المركبه', 'TRAFFIC FILE', 'CHASSIS', 'الشاسيه', 'PLATE NO', 'رقم اللوحه', 'ENGINE NO', 'VEHICLE', 'مركبه', 'TRAFFIC'])
  s.court = count(['COURT', 'محكمه', 'CASE NO', 'رقم القضيه', 'قضيه', 'JUDGE', 'القاضي', 'DEFENDANT', 'CLAIMANT', 'المدعي', 'المدعى عليه', 'دعوي', 'اشعار'])
  s.customs = count(['CUSTOMS', 'جمارك', 'جمركي', 'BILL OF ENTRY', 'DECLARATION', 'HS CODE', 'CONSIGNMENT', 'BILL OF LADING', 'AIRWAY BILL', 'SHIPMENT', 'شحنه', 'CARGO', 'IMPORTER', 'EXPORTER', 'CONTAINER', 'PACKING LIST', 'مستورد'])
  s.ticket = count(['FLIGHT', 'E-TICKET', 'ETICKET', 'BOARDING', 'PNR', 'ITINERARY', 'PASSENGER', 'AIRLINE', 'AIRWAYS', 'تذكره', 'رحله', 'DEPARTURE', 'ARRIVAL', 'BOOKING REFERENCE', 'TICKET'])
  s.noc = count(['NO OBJECTION', 'NO-OBJECTION', 'NOC', 'عدم ممانعه', 'لا مانع', 'TO WHOM IT MAY CONCERN', 'لمن يهمه الامر'])
  s.fine_letter = count(['FINE', 'VIOLATION', 'مخالفه', 'غرامه', 'OVERSTAY', 'GDRFA', 'LETTER', 'خطاب', 'PENALTY'])
  s.mohre_form = count(['CANCELLATION', 'الغاء', 'MOHRE', 'MINISTRY OF HUMAN RESOURCES', 'وزاره الموارد', 'EMPLOYEE', 'FORM', 'نموذج', 'طلب'])
  s.audit = count(['AUDITOR', 'AUDIT', 'تقرير مدقق', 'مدقق الحسابات', 'تدقيق', 'FINANCIAL STATEMENTS', 'OPINION', 'BALANCE SHEET', 'قائمه المركز المالي', 'INDEPENDENT'])
  s.approval = count(['INITIAL APPROVAL', 'موافقه مبدئيه', 'الموافقه المبدئيه', 'APPROVAL LETTER', 'خطاب موافقه', 'موافقه الجهه', 'EXTERNAL APPROVAL', 'APPROVED ACTIVITY', 'موافقه على النشاط', 'NO OBJECTION', 'عدم ممانعه', 'APPROVAL', 'موافقه'])
  s.resolution = count(['SHAREHOLDERS RESOLUTION', 'BOARD RESOLUTION', 'FOUNDING RESOLUTION', 'قرار التاسيس', 'قرار الشركاء', 'قرار مجلس الاداره', 'MINUTES OF MEETING', 'محضر اجتماع', 'RESOLVED', 'قرر الشركاء', 'AUTHORIZED BODY', 'الجهه المخوله', 'RESOLUTION', 'قرار'])
  s.national_id = count(['NATIONAL IDENTITY', 'NATIONAL ID', 'الهويه الوطنيه', 'بطاقه وطنيه', 'الرقم الوطني', 'CNIC', 'AADHAAR', 'IDENTITY CARD', 'بطاقه هويه', 'NATIONAL NUMBER', 'رقم الهويه'])
  s.title_deed = count(['TITLE DEED', 'سند ملكيه', 'سند الملكيه', 'OWNERSHIP CERTIFICATE', 'شهاده ملكيه', 'DUBAI LAND DEPARTMENT', 'دائره الاراضي والاملاك', 'PLOT NO', 'رقم القطعه', 'PROPERTY NO', 'رقم العقار', 'FREEHOLD', 'MAKANI'])
  s.cancellation = count(['CANCELLATION CERTIFICATE', 'شهاده الغاء', 'الغاء الرخصه', 'LICENCE CANCELLATION', 'LICENSE CANCELLATION', 'LIQUIDATION', 'تصفيه', 'مصفي', 'LIQUIDATOR', 'CANCELLED', 'ملغي', 'الغاء', 'CANCELLATION'])
  s.payroll = count(['PAYROLL', 'كشف رواتب', 'SALARY CERTIFICATE', 'شهاده راتب', 'PAYSLIP', 'PAY SLIP', 'قسيمه راتب', 'WAGE PROTECTION', 'WPS', 'حمايه الاجور', 'SALARY TRANSFER', 'تحويل راتب', 'NET SALARY', 'صافي الراتب'])
  s.sale_agreement = count(['SALE AGREEMENT', 'عقد بيع', 'TRANSFER AGREEMENT', 'عقد تنازل', 'ASSIGNMENT AGREEMENT', 'بيع وشراء', 'SELLER', 'البائع', 'BUYER', 'المشتري', 'PURCHASE PRICE', 'ثمن البيع', 'تنازل عن'])
  s.payment_voucher = count(['PAYMENT VOUCHER', 'اذن دفع', 'سند صرف', 'RECEIPT VOUCHER', 'سند قبض', 'PAYMENT RECEIPT', 'ايصال دفع', 'VOUCHER NO', 'رقم الاذن', 'PAID TO', 'دفع الى'])
  s.legal_translation = count(['LEGAL TRANSLATION', 'ترجمه قانونيه', 'الترجمه القانونيه', 'CERTIFIED TRANSLATION', 'ترجمه معتمده', 'SWORN TRANSLATOR', 'مترجم قانوني', 'TRANSLATED BY', 'ترجم بواسطه', 'TRUE TRANSLATION'])
  // Distinctive headings outweigh the issuing authority's name, which several document types share
  // (an initial approval from the economy department is not a trade licence).
  if (has('INITIAL APPROVAL') || has('موافقه مبدئيه')) s.approval += 2
  if (has('SHAREHOLDERS RESOLUTION') || has('قرار الشركاء')) s.resolution += 2
  if (has('LEGAL TRANSLATION') || has('ترجمه قانونيه')) s.legal_translation += 2
  if (has('TITLE DEED') || has('سند ملكيه')) s.title_deed += 2
  s.application_form = count(['APPLICATION FORM', 'نموذج طلب', 'COMPANY FORMATION', 'تاسيس شركه', 'تاسيس الشركه', 'TRADE NAME', 'الاسم التجاري', 'APPLICANT', 'مقدم الطلب', 'SHAREHOLDER', 'الشريك', 'BUSINESS ACTIVITY', 'النشاط التجاري', 'FREE ZONE', 'المنطقه الحره'])
  s.business_plan = count(['BUSINESS PLAN', 'خطه عمل', 'خطه العمل', 'EXECUTIVE SUMMARY', 'ملخص تنفيذي', 'FEASIBILITY', 'دراسه جدوي', 'BUSINESS SUMMARY', 'ملخص النشاط', 'MARKET', 'السوق', 'REVENUE', 'الايرادات', 'PROJECT', 'المشروع', 'INVESTMENT', 'الاستثمار'])
  s.address_proof = count(['PROOF OF ADDRESS', 'اثبات عنوان', 'اثبات العنوان', 'UTILITY BILL', 'فاتوره كهرباء', 'فاتوره ماء', 'DEWA', 'SEWA', 'FEWA', 'ADDRESS', 'العنوان', 'RESIDENTIAL ADDRESS', 'عنوان السكن'])
  s.ehs_approval = count(['EHS', 'ENVIRONMENT HEALTH', 'البيئه والصحه والسلامه', 'HEALTH AND SAFETY', 'الصحه والسلامه', 'APPROVAL', 'موافقه', 'JAFZA', 'جبل علي'])
  if (has('APPLICATION FORM') || has('نموذج طلب')) s.application_form += 2
  if (has('BUSINESS PLAN') || has('خطه عمل') || has('FEASIBILITY') || has('دراسه جدوي')) s.business_plan += 2
  if (has('PROOF OF ADDRESS') || has('اثبات عنوان')) s.address_proof += 2
  if (has('EHS') || has('البيئه والصحه والسلامه')) s.ehs_approval += 2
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
    // A photo has (almost) no text. An image in the photo slot is refused only on overwhelming
    // OCR evidence of another document: a real personal photo can carry a studio stamp or
    // background text that scores a few keywords, and refusing it blocks the customer for a
    // file a person can judge at a glance. A PDF that clearly reads as another document is
    // still a mismatch at the normal threshold.
    if (bestScore >= (isImage ? CLEAR + 2 : CLEAR)) return { status: 'mismatch', detected: bestType }
    if (!isImage) return { status: 'review', reason: 'fields_not_found' }
    return { status: 'review', reason: 'photo_not_machine_checked' }
  }
  const ownType = want.find((w) => score[w] === own) as DocType
  if (own >= CLEAR && own >= bestScore - 1) return { status: 'match', type: ownType }
  // Clearly another document, with no real sign of the requested one: refuse.
  if (bestScore >= CLEAR && !want.includes(bestType) && own < SOME) return { status: 'mismatch', detected: bestType }
  // A PDF whose text was read and shows no sign of the requested document is refused: the reading
  // is reliable, so the file really is something else. An image is different — OCR on a phone
  // photo of a real passport fails on glare, angle and rotation, and refusing it tells the
  // customer their genuine document is "the wrong file" with no way forward (owner's own
  // passport photo, 28 Dec 2026). An unreadable image is kept for a person instead; only an
  // image that clearly reads as another document (above) is refused.
  if (own < SOME) return isImage ? { status: 'review', reason: 'unreadable' } : { status: 'unrecognised' }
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
