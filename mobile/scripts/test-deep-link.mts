import assert from 'node:assert'
import { parseDeepLink } from '../src/deepLink.ts'

const app = 'https://app.truthfulclearance.com/'
// request + sections (email steps 09-23, 30, 33)
assert.deepEqual(parseDeepLink(app + '?request=abc-1'), { page: 'requests', requestId: 'abc-1', section: 'detail', kind: 'request' })
assert.equal(parseDeepLink(app + '?request=abc-1&documents=1')?.section, 'documents')
assert.equal(parseDeepLink(app + '?request=abc-1&quote=1')?.section, 'finance')
assert.equal(parseDeepLink(app + '?request=abc-1&review=1')?.section, 'review')
assert.equal(parseDeepLink(app + '?request=abc-1&renewal=1')?.section, 'renewal')
assert.equal(parseDeepLink(app + '?request=abc-1&followup=yes')?.section, 'followup')
assert.equal(parseDeepLink(app + '?request=abc-1&checklist=1')?.section, 'checklist')
// invoice (steps 14/15), draft (31)
assert.deepEqual(parseDeepLink(app + '?invoice=inv-9'), { page: 'requests', requestId: undefined, invoiceId: 'inv-9', section: 'finance', kind: 'invoice' })
assert.equal(parseDeepLink(app + '?draft=d-1')?.kind, 'draft')
// new request (04/05/34), services audiences (06)
assert.deepEqual(parseDeepLink(app + '?new=1'), { page: 'newrequest' })
assert.deepEqual(parseDeepLink(app + '?services=companies'), { page: 'services', audience: 'business' })
assert.deepEqual(parseDeepLink(app + '?services=individuals'), { page: 'services', audience: 'individual' })
assert.deepEqual(parseDeepLink(app + '?services=residents'), { page: 'services', audience: 'individual' })
// appointment/inquiry/consultation (24-28): routed, App falls back to profile when unmatched
for (const k of ['appointment', 'inquiry', 'consultation'] as const)
  assert.deepEqual(parseDeepLink(app + `?${k}=x-1`), { page: 'requests', requestId: 'x-1', section: 'detail', kind: k })
assert.equal(parseDeepLink(app + '?appointment=APT-1&confirm=1')?.kind, 'appointment')
// standalone section flags, native scheme path form
assert.equal(parseDeepLink(app + '?documents=1')?.page, 'requests')
assert.equal(parseDeepLink('truthfulpro://request/abc-1')?.requestId, 'abc-1')
// unknown / malformed: ignored safely
assert.equal(parseDeepLink(app), null)
assert.equal(parseDeepLink(app + '?utm_source=x'), null)
assert.equal(parseDeepLink(app + '?request=' + encodeURIComponent('<script>')), null)
assert.equal(parseDeepLink(null), null)
assert.equal(parseDeepLink(''), null)
console.log('deep-link ok')
