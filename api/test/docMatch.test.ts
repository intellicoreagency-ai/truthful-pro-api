import { documentExpiry } from '../src/docMatch'
// Content check rules on SYNTHETIC text only (no real identity data anywhere in this file).
import { describe, expect, it } from 'vitest'
import { SLOT_TYPES, decide, requiredFileSlots, scoreTypes, slotAllowed, slotFromLabel } from '../src/docMatch'
import { fixedFee } from '../src/finance'
import slots from '../src/slots.generated.json'

const PASSPORT = 'REPUBLIC OF TESTLAND\nPASSPORT\nPassport No X1234567\nPlace of birth TESTCITY\nDate of expiry 01 JAN 2031\nP<TSTSAMPLE<<TEST<<<<<<<<<<<<<<<<<<<<<<<<<<<\nX1234567<0TST9001017F3101017<<<<<<<<<<<<<<00'
const EID = 'UNITED ARAB EMIRATES\nRESIDENT IDENTITY CARD\nID Number 784-1990-1234567-1\nName Test Sample'
const INVOICE = 'TAX INVOICE\nInvoice No 1001\nBill To: Test Trading\nSubtotal 100.00\nVAT 5%\nTotal due 105.00 AED\nTRN 100000000000003'
const LICENCE = 'DEPARTMENT OF ECONOMY AND TOURISM\nCOMMERCIAL LICENSE\nLicense No 123456\nLegal form Limited Liability Company\nرقم الرخصة'
const EJARI = 'EJARI\nTenancy Contract\nLandlord Test Owner\nTenant Test Sample\nAnnual rent 50,000 AED'

describe('document content rules', () => {
  it('accepts the right document for its slot', () => {
    expect(decide('passport', PASSPORT, false)).toEqual({ status: 'match', type: 'passport' })
    expect(decide('core-id', EID, false)).toEqual({ status: 'match', type: 'emirates_id' })
    expect(decide('core-licence', LICENCE, false)).toEqual({ status: 'match', type: 'trade_licence' })
    expect(decide('core-ejari', EJARI, false)).toEqual({ status: 'match', type: 'tenancy' })
  })
  it('refuses an invoice in the passport slot, whatever the file is called', () => {
    expect(decide('passport', INVOICE, false)).toEqual({ status: 'mismatch', detected: 'invoice' })
  })
  it('refuses an Emirates ID in the passport slot, and a passport in the Emirates ID slot', () => {
    expect(decide('core-passport', EID, false)).toEqual({ status: 'mismatch', detected: 'emirates_id' })
    expect(decide('core-id', PASSPORT, false)).toEqual({ status: 'mismatch', detected: 'passport' })
  })
  it('accepts either ID or passport where the slot asks for "ID or passport"', () => {
    expect(decide('id', PASSPORT, false).status).toBe('match')
    expect(decide('id', EID, false).status).toBe('match')
  })
  it('sends unreadable or unclear files to a person instead of accepting them', () => {
    // An image OCR could not read is kept for a person, never refused as the wrong file:
    // a real passport photo fails OCR on glare/rotation (owner's own photo, 28 Dec 2026).
    expect(decide('passport', '', true)).toEqual({ status: 'review', reason: 'unreadable' })
    expect(decide('passport', 'blurry ### ~~', true)).toEqual({ status: 'review', reason: 'unreadable' })
    expect(decide('core-ejari', '', true)).toEqual({ status: 'review', reason: 'unreadable' })
    expect(decide('passport', 'some long letter about a visit to the office with no document fields at all in it here', false)).toEqual({ status: 'unrecognised' })
    expect(decide('core-licence', 'some long letter about a visit to the office with no document fields at all in it here', false)).toEqual({ status: 'unrecognised' })
    expect(decide('passport', null, false)).toEqual({ status: 'review', reason: 'inspector_unavailable' })
    expect(decide(null, PASSPORT, false)).toEqual({ status: 'review', reason: 'no_slot' })
  })
  it('recognises the other typed documents in their slots and refuses anything else', () => {
    const SAMPLES: Record<string, [string, string]> = {
      employment: ['MOHRE Employment Contract\nEmployer Test Co\nEmployee Test Sample\nBasic salary 5000 AED\nProbation 6 months', 'employment'],
      'police-clearance': ['Certificate of Good Conduct\nPolice Clearance Certificate\nNo criminal record\nDubai Police', 'police-clearance'],
      'establishment-card': ['Establishment Card\nEstablishment No 1234\nCompany Code 99\nMinistry of Human Resources', 'establishment-card'],
      certificate: ['TEST UNIVERSITY\nThis certifies that Test Sample has completed the Bachelor degree\nGraduation 2020\nCertificate', 'certificate'],
      birth: ['Birth Certificate\nDate of birth 01/01/2026\nPlace of birth Dubai\nFather Test\nMother Test', 'birth'],
      marriage: ['Marriage Certificate\nHusband Test Sample\nWife Test Sample\nMarriage contract', 'marriage'],
      medical: ['Medical Fitness Certificate\nMedical examination\nHIV negative\nChest X-ray normal\nFit for residence', 'medical'],
      vehicle: ['Vehicle Registration\nTraffic File No 123\nChassis No ABC123\nPlate No A 12345', 'vehicle'],
      ticket: ['E-ticket Itinerary\nPassenger Test Sample\nFlight EK 001 Departure Dubai Arrival London\nBooking reference ABC123', 'ticket'],
      'company-noc': ['To whom it may concern\nNo Objection Certificate NOC\nThe company has no objection to the employee', 'company-noc'],
      declaration: ['Customs Declaration\nBill of entry\nImporter Test Trading\nHS code 8471\nConsignment shipment cargo', 'declaration'],
    }
    for (const [slot, [text]] of Object.entries(SAMPLES)) {
      expect(decide(slot, text, false).status, slot).toBe('match')
      expect(decide(slot, INVOICE, false).status, `${slot} refuses an invoice`).toBe('mismatch')
      expect(decide(slot, 'some long letter about a visit to the office with no document fields at all in it here', false).status, `${slot} refuses random text`).toBe('unrecognised')
      expect(decide(slot, '', true).status, `${slot} keeps an unreadable image for review`).toBe('review')
    }
  })
  it('recognises licences from the other emirates and free zones, Tawtheeq contracts, and refuses ordinary text', () => {
    const AD = 'Abu Dhabi Department of Economic Development\nCommercial License\nLicense No CN-1234567\nLegal form Limited Liability Company\nTAMM'
    const DMCC = 'DMCC Free Zone\nBusiness License\nLicense No 1234\nLegal form Free Zone Company'
    const SHJ = 'حكومة الشارقة دائرة التنمية الاقتصادية\nرخصة تجارية\nرقم الرخصة 123\nالشكل القانوني'
    const TAW = 'Tawtheeq Tenancy Contract\nLessor Test Owner\nLessee Test Sample\nContract period 1 year\nPremises No 12'
    for (const t of [AD, DMCC, SHJ]) expect(decide('core-licence', t, false).status).toBe('match')
    expect(decide('core-ejari', TAW, false).status).toBe('match')
    const NEWS = 'We added a new menu to the restaurant last week and the free zone shuttle was moved because the road was closed for the issue date announcement.'
    expect(decide('core-licence', NEWS, false).status).toBe('unrecognised')
    expect(decide('core-ejari', NEWS, false).status).toBe('unrecognised')
  })
  it('passport slot: dummy wrong PDF text is refused, partial sign is review, scanner down is review (never match, never wrong_document)', () => {
    // A dummy PDF whose text was read: no sign of a passport at all -> refused as wrong_document upstream.
    expect(decide('passport', 'Dummy document for testing only. This is not an identity document and contains no official fields at all.', false))
      .toEqual({ status: 'unrecognised' })
    // Some sign of a passport but too little readable text to confirm it -> a person looks.
    expect(decide('passport', 'PASSPORT\nDate of expiry', false)).toEqual({ status: 'review', reason: 'unreadable' })
    // No reading at all (scanner/OCR down): we know nothing about the file, so it must not be
    // refused as the wrong document and must not pass as a match either.
    expect(decide('passport', null, false)).toEqual({ status: 'review', reason: 'inspector_unavailable' })
  })
  it('photos: another document is refused, anything else is looked at by a person', () => {
    expect(decide('photo', INVOICE, false)).toEqual({ status: 'mismatch', detected: 'invoice' })
    expect(decide('core-photo', '', true)).toEqual({ status: 'review', reason: 'photo_not_machine_checked' })
    // A personal-photo image is not refused on a few OCR words (studio stamp / background text);
    // only overwhelming evidence of another document refuses it.
    expect(decide('core-photo', 'INVOICE VAT TRN', true)).toEqual({ status: 'review', reason: 'photo_not_machine_checked' })
    expect(decide('photo', INVOICE, true)).toEqual({ status: 'mismatch', detected: 'invoice' })
  })
  it('generic slots are not type-checked', () => {
    expect(decide('document', INVOICE, false)).toEqual({ status: 'not_checked' })
    // Only truly generic slots stay unchecked; every named document slot is typed (owner, 25 Dec 2026).
    const GENERIC = ['core-other', 'extra', 'evidence', 'support', 'document', 'instrument', 'source', 'original', 'contracts', 'bank']
    for (const slot of Object.keys((slots as { slots: Record<string, unknown> }).slots))
      expect(GENERIC.includes(slot) || !!SLOT_TYPES[slot], slot).toBe(true)
  })
  it('instant check covers initial approvals and the other named documents (owner, 25 Dec 2026)', () => {
    const SAMPLES: Record<string, string> = {
      activity: 'INITIAL APPROVAL\nDepartment of Economy and Tourism\nGovernment of Dubai\nTrade name Test Trading\nLegal form Limited Liability Company\nموافقة مبدئية',
      approval: 'AUTHORIZATION LETTER\nخطاب تفويض\nNotary Public\nكاتب العدل\nالوكيل Test Sample',
      resolution: 'SHAREHOLDERS RESOLUTION\nقرار الشركاء\nMinutes of meeting\nResolved to appoint the manager',
      'pro-licence': 'PROFESSIONAL LICENSE\nالترخيص المهني\nLicense No 777\nDepartment of Economy',
      'home-id': 'NATIONAL IDENTITY CARD\nNational ID Number 123456789\nName Test Sample',
      'mb-number': 'WORK PERMIT\nتصريح العمل\nMB Number 123456\nPerson Code 99\nMOHRE',
      property: 'TITLE DEED\nسند ملكية\nDubai Land Department\nPlot No 123\nProperty No 456',
      cancellation: 'TRADE LICENCE CANCELLATION\nشهادة إلغاء\nLiquidation completed\nالمصفي Test',
      payroll: 'PAYROLL\nكشف رواتب\nSalary certificate\nNet salary 5000 AED\nWPS wage protection',
      sale: 'SALE AGREEMENT\nعقد بيع\nSeller Test One\nBuyer Test Two\nPurchase price 100000 AED',
      profession: 'NO OBJECTION\nعدم ممانعة\nTo whom it may concern\nProfession change letter for the employee',
      voucher: 'PAYMENT VOUCHER\nإذن دفع\nVoucher No 42\nPaid to Test Trading',
      translation: 'LEGAL TRANSLATION\nترجمة قانونية\nCertified translation\nSworn translator stamp\nPassport copy translated',
      'core-visa': 'ENTRY PERMIT\nإذن دخول\nVisit visa\nUID No 123456\nValid until 01 JAN 2027',
      employment: 'عقد عمل\nMOHRE Employment Contract\nEmployer Test Co\nEmployee Test Sample\nBasic salary 5000 AED',
      permit: 'WORK PERMIT\nتصريح عمل\nLabour card\nPerson code 99\nJob title Clerk\nMOHRE',
    }
    for (const [slot, text] of Object.entries(SAMPLES)) {
      expect(decide(slot, text, false).status, slot).toBe('match')
      expect(decide(slot, INVOICE, false).status, `${slot} refuses an invoice`).toBe('mismatch')
      expect(decide(slot, '', true).status, `${slot} keeps an unreadable image for review`).toBe('review')
    }
    // An initial approval is not a trade licence, and a UAE ID is not a home-country national ID.
    expect(decide('core-licence', SAMPLES.activity!, false).status).not.toBe('match')
    expect(decide('home-id', EID, false).status).not.toBe('match')
    expect(slotFromLabel('موافقة مبدئية', 'Initial approval')).toBe('activity')
    expect(slotFromLabel('عقد عمل', 'Employment contract')).toBe('employment')
  })
  it('reads Arabic wording too', () => {
    expect(scoreTypes('فاتورة ضريبية\nالمجموع').invoice).toBeGreaterThanOrEqual(2)
    expect(slotFromLabel('صورة جواز السفر', 'Passport copy')).toBe('core-passport')
    expect(slotFromLabel('الهوية الإماراتية', 'Emirates ID')).toBe('core-id')
    expect(slotFromLabel('شهادة طبية', 'Medical certificate')).toBeNull()
  })
  it('checks that a slot belongs to the request service and transaction', () => {
    expect(slotAllowed('residency-individuals', 'issue-residency', 'passport')).toBe(true)
    expect(slotAllowed('residency-individuals', 'issue-residency', 'core-licence')).toBe(false)
    expect(slotAllowed('no-such-service', undefined, 'passport')).toBe(false)
  })
  it('old translate-official drafts resolve as translate-legal (slots and fee), nothing stranded', () => {
    const legacy = requiredFileSlots('legal-translation-individuals', { actionId: 'translate-official' })
    expect(legacy).not.toBeNull()
    expect(legacy).toEqual(requiredFileSlots('legal-translation-individuals', { actionId: 'translate-legal' }))
    expect(slotAllowed('legal-translation-individuals', 'translate-official', 'document')).toBe(true)
    expect(fixedFee('legal-translation-individuals', 'translate-official', { case: 0, pages: 2 }))
      .toBe(fixedFee('legal-translation-individuals', 'translate-legal', { case: 0, pages: 2 }))
    expect(fixedFee('legal-translation-individuals', 'translate-official', { case: 0, pages: 2 })).toBeGreaterThan(0)
    // The alias is scoped: it does not invent actions for other services.
    expect(requiredFileSlots('legal-translation-companies', { actionId: 'translate-official' })).toBeNull()
  })
  it('every typed slot exists in the catalogue the app exports', () => {
    for (const s of Object.keys(SLOT_TYPES)) expect((slots as { slots: Record<string, unknown> }).slots[s], s).toBeTruthy()
  })
})


it('reads only unambiguous, labelled expiry dates', () => {
  const now = new Date('2026-06-10T00:00:00Z')
  expect(documentExpiry('passport', 'Date of expiry: 01 JAN 2025', now)).toBe('expired')
  expect(documentExpiry('emirates_id', 'تاريخ الانتهاء: ٢٠٢٧-٠٥-٠١', now)).toBe('current')
  expect(documentExpiry('passport', 'Date of expiry: 03/04/2027', now)).toBe('review')
  expect(documentExpiry('passport', 'Date of birth: 1990-01-01', now)).toBe('review')
  expect(documentExpiry('passport', 'Date of expiry: 2027-02-30', now)).toBe('review')
  expect(documentExpiry('photo', null, now)).toBe('not_applicable')
})
