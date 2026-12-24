// Prices shown before a request starts must be owner-approved, sane, and belong to real services (no dummy fees).
import assert from 'node:assert/strict';
import {catalogueServices} from '../src/services.ts';
import {PRICE_GUIDE,formatRange} from '../src/priceGuide.ts';
import {govFeesFor} from '../src/govFees.ts';
import {feeForCase,priceFor,quoteOnlyFor,rateFee} from '../src/servicePrices.ts';

for(const [id,g] of Object.entries(PRICE_GUIDE)){
  assert.ok(catalogueServices.some(s=>s.id===id),`${id}: not a real service`);
  assert.ok(g.approvedBy.trim().length>1,`${id}: owner approval (name) is required before a price can be shown`);
  assert.match(g.approvedOn,/^20\d\d-\d\d-\d\d$/,`${id}: approval date YYYY-MM-DD`);
  assert.ok(g.government||g.service,`${id}: at least one range`);
  for(const r of [g.government,g.service])if(r){assert.ok(Number.isInteger(r[0])&&Number.isInteger(r[1])&&r[0]>0&&r[0]<=r[1],`${id}: bad range ${r}`)}
}
assert.equal(formatRange([300,1200]),'300 – 1,200');
assert.equal(formatRange([500,500]),'500');
for(const service of ['labor-employment','work-permits']){
  const fee=govFeesFor(service,'amend-permit')!;
  assert.deepEqual(fee.totals.map(t=>t.aed),[50]);
  assert.equal(priceFor(service,'amend-permit')??rateFee(fee.totals[0].aed),150);
}
// Owner, 11 Dec 2026: Ejari (commercial and residential) is AED 5,000 all in.
for(const [service,action] of [['ejari-individuals','register-tenancy'],['ejari-individuals','renew-tenancy'],['ejari-companies','register-tenancy'],['ejari-companies','renew-tenancy'],['commercial-ejari','issue-ejari'],['commercial-ejari','renew-ejari']]){
  const fee=govFeesFor(service,action)!;
  assert.equal(fee.lump,true);
  assert.deepEqual(fee.totals.map(t=>t.aed),[5000]);
}
// Owner, 24 Dec 2026: 33% of government fees, AED 150 minimum.
assert.equal(rateFee(454),150);
assert.equal(rateFee(500),165);
assert.equal(rateFee(600),198);
assert.equal(govFeesFor('ejari-individuals','cancel-tenancy'),undefined);
// Legal translation per page: Arabic → English 70 + 20; another language → Arabic 170 + 30 (owner, 11 Dec 2026).
assert.deepEqual(govFeesFor('legal-translation-individuals','translate-legal')?.totals.map(t=>t.aed),[70,170]);
assert.deepEqual([0,1].map(i=>feeForCase('legal-translation-individuals','translate-legal',i)),[20,30]);
// 33% of each case's government fee, never the same fixed fee for every case.
assert.deepEqual([0,1].map(i=>feeForCase('family-sponsorship','issue-family',i)),[1054,629]);
assert.equal(feeForCase('emirates-id','amend-id',0),150);
// AED 1,000 fixed (owner, 24 Dec 2026) wins over the percentage in every government-fee case.
for(const [service,action,cases] of [['immigration-visas','issue-residency',2],['residency-individuals','issue-residency',2],['immigration-visas','issue-entry-visa',2],['labor-employment','issue-permit',3],['labor-employment','renew-permit',3],['labor-employment','transfer-worker',3],['work-permits','issue-permit',3],['work-permits','renew-permit',3]] as const)
  assert.deepEqual(Array.from({length:cases},(_,i)=>feeForCase(service,action,i)),Array(cases).fill(1000),`${service}:${action}`);
// Debt collection is quote-only: from AED 10,000 upfront + 15% of the awarded amount, team confirms, no automatic fee/invoice.
assert.deepEqual(quoteOnlyFor('courts-legal-companies','collect-claims'),{fromAed:10000,awardedRate:0.15});
assert.equal(feeForCase('courts-legal-companies','collect-claims',0),undefined);
assert.equal(priceFor('courts-legal-companies','collect-claims'),undefined);
console.log(`PASS: price guide (${Object.keys(PRICE_GUIDE).length} owner-approved ranges; none shown otherwise).`);
