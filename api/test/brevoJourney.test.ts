import { describe, expect, it } from 'vitest'
import { BREVO_KINDS, BREVO_LANGS, BREVO_SUBJECTS, BREVO_TEMPLATES, BREVO_WAITS, brevoJourneyEnabled, brevoTemplateId } from '../src/brevoTemplates'

describe('Brevo journey map', () => {
  it('maps 20 steps x 6 languages to 120 unique template IDs 190-309', () => {
    expect(BREVO_KINDS).toHaveLength(20)
    const ids = BREVO_KINDS.flatMap((k) => BREVO_LANGS.map((l) => BREVO_TEMPLATES[k][l]))
    expect(ids).toHaveLength(120)
    expect(new Set(ids).size).toBe(120)
    expect(Math.min(...ids)).toBe(190)
    expect(Math.max(...ids)).toBe(309)
    for (const k of BREVO_KINDS) for (const l of BREVO_LANGS) expect(BREVO_SUBJECTS[k][l].length).toBeGreaterThan(2)
  })
  it('stays off until the owner enables it; code templates resolve ({{params.code}} verified)', () => {
    expect(brevoJourneyEnabled({})).toBe(false)
    expect(brevoJourneyEnabled({ BREVO_JOURNEY_ENABLED: 'true' })).toBe(true)
    expect(brevoTemplateId('code', 'ar')).toBe(208); expect(brevoTemplateId('code', 'zh')).toBe(213)
    expect(brevoTemplateId('welcome', 'ar')).toBe(190)
    expect(brevoTemplateId('renewal_reminder', 'zh')).toBe(309)
    expect(brevoTemplateId('welcome', 'xx')).toBe(190) // unknown language falls back to Arabic
  })
  it('defines the four waits with exits', () => {
    expect(BREVO_WAITS.confirm_reminder.waitMs).toBe(24 * 3600000)
    expect(BREVO_WAITS.payment_reminder.waitMs).toBe(3 * 86400000)
    expect(BREVO_WAITS.review_request.waitMs).toBe(2 * 86400000)
    expect(BREVO_WAITS.renewal_reminder.exit).toContain('max 2')
  })
})
