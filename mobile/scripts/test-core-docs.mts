// Document sets per applicant (owner, 6 Dec 2026): newcomers get passport, photo, visa; residents get ID and residence; companies their own set.
import assert from 'node:assert/strict';
import {structureFor} from '../src/serviceDetails.ts';
import {withCoreDocs,tileName} from '../src/request/coreDocs.ts';

const issue=structureFor('residency-individuals').actions.find(a=>a.id==='issue-residency')!;
const ids=(s:'resident'|'visitor')=>withCoreDocs(issue,'residency-individuals',s).docs.map(d=>d.id);
const visitor=ids('visitor'),resident=ids('resident');
for(const want of ['passport','photo','core-visa'])assert.ok(visitor.includes(want),'newcomer must be asked for '+want);
for(const hidden of ['core-id','core-residency','core-other','support-cancel'])assert.ok(!visitor.includes(hidden),'newcomer must not be asked for '+hidden);
for(const want of ['core-id','passport','photo','core-residency','core-ejari','core-poa','core-bank','core-other'])assert.ok(resident.includes(want),'resident must be offered '+want);
for(const list of [visitor,resident])assert.equal(new Set(list).size,list.length,'no document twice');
// Required documents of the transaction always stay, whoever applies.
for(const s of ['resident','visitor'] as const)for(const d of issue.documents.filter(d=>!d.optional))assert.ok(ids(s).includes(d.id),s+' lost required '+d.id);

const licence=structureFor('trade-licenses').actions[0]!;
const biz=withCoreDocs(licence,'trade-licenses','visitor').docs.map(d=>d.id);
assert.ok(biz.includes('core-licence')||biz.includes('licence'),'company set must include the trade licence');
for(const want of ['core-moa','core-other'])assert.ok(biz.includes(want),'company set must include '+want);
assert.ok(!biz.includes('core-visa'),'companies never get the newcomer set');

assert.equal(tileName({id:'x',ar:'صورة شخصية حديثة',en:'Recent Personal Photo'},'ar'),'صورة شخصية');
assert.equal(tileName({id:'x',ar:'نسخة الهوية الإماراتية إن وجدت',en:'Emirates ID Copy, if available'},'ar'),'الهوية');
assert.equal(tileName({id:'x',ar:'نسخة الهوية الإماراتية إن وجدت',en:'Emirates ID Copy, if available'},'en'),'Emirates ID');
console.log('core documents OK');
