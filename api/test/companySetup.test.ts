// Company set-up pricing cases (owner, 29 Dec 2026): 33 mainland/free-zone variants, our fee fixed
// AED 5,000 to issue / 2,500 to renew in every case — including zones whose authority total is
// unpublished («يُؤكد بعرض الجهة») — and the variant document slots are accepted by the server.
import { describe, expect, it } from 'vitest'
import { fixedFee } from '../src/finance'
import { slotAllowed } from '../src/docMatch'

describe('company set-up fixed fees', () => {
  it('invoices 5,000 for every formation/issuance case and 2,500 for every renewal case', () => {
    for (let c = 0; c < 33; c++) {
      expect(fixedFee('company-formation', 'form-company', { case: c })).toBe(500000)
      expect(fixedFee('company-formation', 'issue-licence', { case: c })).toBe(500000)
      expect(fixedFee('trade-licenses', 'renew-licence', { case: c })).toBe(250000)
    }
  })
  it('invoices nothing for a missing or out-of-range case', () => {
    expect(fixedFee('company-formation', 'form-company', {})).toBeUndefined()
    expect(fixedFee('company-formation', 'form-company', { case: 33 })).toBeUndefined()
    expect(fixedFee('trade-licenses', 'renew-licence', { case: -1 })).toBeUndefined()
  })
  it('accepts the free-zone document slots on the set-up transactions', () => {
    for (const slot of ['application-form', 'ehs-approval', 'business-plan', 'founding-resolution', 'noc', 'feasibility-study', 'business-summary', 'address-proof', 'photo'])
      expect(slotAllowed('company-formation', 'form-company', slot), slot).toBe(true)
    expect(slotAllowed('trade-licenses', 'renew-licence', 'establishment-card')).toBe(true)
    expect(slotAllowed('company-formation', 'form-company', 'made-up-slot')).toBe(false)
  })
})
