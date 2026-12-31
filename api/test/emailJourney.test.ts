import { describe, expect, it } from 'vitest'
import { EMAIL_JOURNEY, EMAIL_LANGS, buildJourneyParams, isJourneyKind, journeyTemplateId } from '../src/emailJourney'

describe('email journey 36x6 mapping', () => {
  it('has 36 steps in receipt order with unique Arabic Brevo ids 679-889', () => {
    expect(EMAIL_JOURNEY).toHaveLength(36)
    expect(EMAIL_JOURNEY.map((x) => x.n)).toEqual(Array.from({ length: 36 }, (_, i) => i + 1))
    const ids = EMAIL_JOURNEY.map((s) => journeyTemplateId(undefined, s.kind, 'ar'))
    expect(new Set(ids).size).toBe(36)
    expect(Math.min(...ids)).toBe(679)
    expect(Math.max(...ids)).toBe(889)
  })
  it('uses built-in HTML for other languages and Arabic as the fallback', () => {
    for (const l of EMAIL_LANGS.filter((x) => x !== 'ar')) expect(Number.isNaN(journeyTemplateId(undefined, 'welcome', l))).toBe(true)
    expect(journeyTemplateId(undefined, 'completed', 'xx')).toBe(799)
  })
  it('ignores stale EMAIL_TEMPLATES overrides and keeps the off switch', () => {
    expect(journeyTemplateId('{"welcome":{"ar":442}}', 'welcome', 'ar')).toBe(679)
    expect(journeyTemplateId('not json', 'welcome', 'ar')).toBe(679)
    expect(Number.isNaN(journeyTemplateId('{"welcome":{"ar":679}}', 'welcome', 'ar', false))).toBe(true)
  })
  it('fills every template param and derives per-request URLs', () => {
    for (const s of EMAIL_JOURNEY) {
      const { params, missing } = buildJourneyParams({}, s.kind, {
        request_id: 'req-1', confirm_url: 'https://x/confirm', code: '123456',
        new_email: 'a@b.co', gov_payment_url: 'https://pay.gov.ae/x', amount: '500.00',
        reference: 'REQ-1', transaction_name: 'Dummy transaction', documents: 'Passport',
        expiry_date: '2027-01-01', appointment_day: 'Monday', appointment_month: 'January',
        time: '10:00', saved_date: '2026-12-27', stage_name: 'Government fees', question: 'How long?', reply: 'Two days.',
      })
      expect(missing, s.kind).toEqual([])
      for (const p of s.params) expect(params[p], `${s.kind}.${p}`).toBeTruthy()
    }
    const { params } = buildJourneyParams({}, 'documents_needed', { request_id: 'req-1', documents: 'Passport' })
    expect(String(params.documents_url)).toContain('request=req-1')
    expect(String(params.documents_url)).toContain('documents=1')
  })
  it('reports event-only params instead of inventing them', () => {
    expect(buildJourneyParams({}, 'government_fees', { request_id: 'r' }).missing).toEqual(['amount', 'gov_payment_url', 'reference', 'transaction_name'])
    expect(buildJourneyParams({}, 'password_reset').missing).toEqual(['code'])
    expect(buildJourneyParams({}, 'confirm_email').missing).toEqual(['confirm_url'])
    expect(buildJourneyParams({}, 'payment_received', { request_id: 'r' }).missing).toEqual(['amount', 'reference', 'transaction_name'])
    expect(buildJourneyParams({}, 'renewal_reminder', { request_id: 'r' }).missing).toEqual(['expiry_date', 'reference', 'transaction_name'])
    expect(buildJourneyParams({}, 'inquiry_reply', { reference: 'R' }).missing).toEqual(['question', 'reply'])
    expect(buildJourneyParams({}, 'consultation_confirmed', { reference: 'R' }).missing).toEqual(['appointment_day', 'appointment_month', 'time'])
    expect(buildJourneyParams({}, 'appointment_booked', {}).missing).toEqual(['appointment_day', 'appointment_month', 'reference', 'time'])
  })
  it('never lets a caller-supplied link replace a derived button URL', () => {
    const { params } = buildJourneyParams({}, 'appointment_booked', {
      reference: 'APT-1', appointment_day: 'Monday', appointment_month: 'January', time: '10:00',
      appointment_id: 'apt-9', appointment_url: 'https://evil.example/x', calendar_url: 'https://evil.example/y',
    })
    expect(String(params.appointment_url)).toContain('appointment=apt-9')
    expect(String(params.calendar_url)).toContain('appointment=apt-9')
    expect(JSON.stringify(params)).not.toContain('evil.example')
    // Event-only official links still pass through from the real event.
    const gov = buildJourneyParams({}, 'government_fees', { amount: '1.00', reference: 'R', transaction_name: 'T', gov_payment_url: 'https://pay.gov.ae/x', request_url: 'https://evil.example/z' })
    expect(gov.params.gov_payment_url).toBe('https://pay.gov.ae/x')
    expect(JSON.stringify(gov.params)).not.toContain('evil.example')
  })
  it('validates kinds', () => {
    expect(isJourneyKind('appointment_booked')).toBe(true)
    expect(isJourneyKind('nope')).toBe(false)
  })
})
