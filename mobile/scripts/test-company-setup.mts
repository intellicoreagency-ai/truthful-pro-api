// Company set-up variants (owner, 29 Dec 2026): mainland/free-zone × Dubai/Sharjah/Ajman, fixed order = pricing case,
// our fee AED 5,000 issue / 2,500 renewal everywhere, unpublished authority totals stay null («يُؤكد بعرض الجهة»)
// and must never break billing of the fixed fee.
import assert from 'node:assert/strict';
import {COMPANY_VARIANTS,documentsForVariant,isCompanySetup,variantById,zonesFor} from '../src/companySetup.ts';
import {govFeesFor} from '../src/govFees.ts';
import {feeForCase,priceFor} from '../src/servicePrices.ts';

assert.equal(COMPANY_VARIANTS.length,33);
assert.deepEqual(COMPANY_VARIANTS.slice(0,3).map(v=>v.id),['mainland-dubai','mainland-sharjah','mainland-ajman']);
// Owner 29 Dec 2026: unknown-fee zones removed from picker; only published-fee zones offered.
assert.equal(zonesFor('dubai').length,COMPANY_VARIANTS.filter(v=>v.kind==='free-zone'&&v.emirate==='dubai').length);
for(const id of ['jafza','dafz','ifza','saif','hamriyah'])assert.ok([...zonesFor('dubai'),...zonesFor('sharjah')].some(v=>v.id===id),id);
assert.equal(new Set(COMPANY_VARIANTS.map(v=>v.id)).size,33);
for(const v of COMPANY_VARIANTS.filter(v=>v.kind==='free-zone')){
  assert.ok(v.source.startsWith('https://'),v.id+' official source');
  assert.equal(v.verified,'2026-12-29');
  assert.ok(v.issueAed===null||v.issueAed>0,v.id+' no invented zero authority fee');
}
assert.equal(priceFor('company-formation','form-company'),5000);
for(const [service,action,fee] of [['company-formation','form-company',5000],['company-formation','issue-licence',5000],['trade-licenses','renew-licence',2500]] as const){
  assert.ok(isCompanySetup(service,action));
  const g=govFeesFor(service,action)!;
  assert.equal(g.totals.length,33,`${service}:${action} one case per variant`);
  assert.deepEqual(Array.from({length:33},(_,i)=>feeForCase(service,action,i)),Array(33).fill(fee),`${service}:${action} fixed fee in every case, published or not`);
  assert.equal(feeForCase(service,action,33),undefined,'case out of range bills nothing');
}
// Published totals only where published; rent-mandatory / unpublished zones stay null.
const issue=govFeesFor('company-formation','form-company')!.totals;
const at=(id:string)=>issue[COMPANY_VARIANTS.findIndex(v=>v.id===id)]!.aed;
assert.equal(at('meydan'),12500);assert.equal(at('spc'),4999);assert.equal(at('amc'),4999);
for(const id of ['mainland-dubai','jafza','dafz','dic','d3','saif','hamriyah','ifza','shcc'])assert.equal(at(id),null,id+' confirmed by authority quote');
const renew=govFeesFor('trade-licenses','renew-licence')!.totals;
assert.equal(renew[COMPANY_VARIANTS.findIndex(v=>v.id==='amc')]!.aed,4999);
assert.equal(renew[COMPANY_VARIANTS.findIndex(v=>v.id==='afz')]!.aed,null,'AFZ offer is not assumed for renewal');
// Documents per variant.
const docs=(id:string,action='form-company')=>documentsForVariant(variantById(id)!,action).map(d=>d.id);
assert.deepEqual(docs('mainland-dubai'),[]);
for(const want of ['application-form','ehs-approval','business-plan'])assert.ok(docs('jafza').includes(want),'JAFZA '+want);
for(const id of ['dic','dmc','dkp','diac','doc','dpc','dsc','dsp','d3'])
  for(const want of ['application-form','partners','founding-resolution'])assert.ok(docs(id).includes(want),id+' '+want);
for(const want of ['noc','feasibility-study'])assert.ok(docs('afz').includes(want),'AFZ '+want);
for(const want of ['application-form','business-summary','partners'])assert.ok(docs('saif').includes(want),'SAIF '+want);
for(const want of ['application-form','partners','photo'])assert.ok(docs('ifza').includes(want),'IFZA '+want);
for(const want of ['partners','photo','address-proof','id','business-plan'])assert.ok(docs('meydan').includes(want),'standard '+want);
assert.deepEqual(docs('meydan','renew-licence'),['establishment-card']);
assert.deepEqual(docs('mainland-sharjah','renew-licence'),[]);
console.log('PASS: company set-up variants (33 cases, fixed 5,000/2,500, unpublished authority totals null).');
