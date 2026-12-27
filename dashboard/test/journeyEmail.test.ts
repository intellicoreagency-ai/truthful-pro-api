import { describe, expect, it } from 'vitest'
import { JOURNEY_STEPS, journeyParams } from '../src/JourneyEmail'

describe('journey email manager panel (steps 24-34; step 6 disabled)', () => {
  it('covers every step 24-34 exactly once and not disabled step 6', () => {
    expect(JOURNEY_STEPS.map((s) => s.n)).toEqual([24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34])
  })
  it('requires the event fields each template needs', () => {
    expect(journeyParams('appointment_booked', { reference: 'APT-1' }).missing)
      .toEqual(['appointment_day', 'appointment_month', 'time'])
    expect(journeyParams('appointment_reminder', { reference: 'APT-1', time: '10:00' }).missing).toEqual(['appointment_day', 'appointment_month'])
    expect(journeyParams('inquiry_reply', { reference: 'INQ-1' }).missing).toEqual(['question', 'reply'])
    expect(journeyParams('thank_you', {}).missing).toEqual([])
    expect(journeyParams('book_appointment', {}).missing).toEqual([])
  })
  it('builds params with the linked request and deep-link id', () => {
    const { params, missing } = journeyParams('appointment_booked',
      { reference: 'APT-1', appointment_day: 'Monday 5', appointment_month: 'January 2027', time: '10:00 AM' }, 'req-1')
    expect(missing).toEqual([])
    expect(params).toMatchObject({ reference: 'APT-1', appointment_id: 'APT-1', request_id: 'req-1' })
    expect(journeyParams('draft_saved', { saved_date: '2026-12-27', transaction_name: 'Emirates ID' }, 'req-2').params)
      .toMatchObject({ draft_id: 'req-2', request_id: 'req-2' })
    expect(journeyParams('inquiry_reply', { reference: 'INQ-1' }).params.inquiry_id).toBe('INQ-1')
  })
})
