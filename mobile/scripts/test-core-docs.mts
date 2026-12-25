// Document sets per applicant (owner, 6 Dec 2026): newcomers get passport, photo, visa; residents get ID and residence; companies their own set.
import assert from 'node:assert/strict';
import {structureFor} from '../src/serviceDetails.ts';
import {withCoreDocs,tileName,visibleUploadDocs} from '../src/request/coreDocs.ts';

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

const {docs,coreIds}=withCoreDocs(issue,'residency-individuals','resident');
const uploadIds=(files:Record<string,unknown>)=>visibleUploadDocs(docs,coreIds,files).map(d=>d.id);
assert.deepEqual(uploadIds({}).filter(id=>coreIds.has(id)),['core-other']);
assert.ok(uploadIds({'core-poa':{name:'previous-upload.pdf'}}).includes('core-poa'),'an existing draft keeps its optional attachment visible');
for(const d of issue.documents.filter(d=>!d.field))assert.ok(uploadIds({}).includes(d.id),'transaction document must stay visible: '+d.id);

for(const service of ['labor-employment','work-permits']){
  const amend=structureFor(service).actions.find(a=>a.id==='amend-permit')!;
  const {docs,coreIds}=withCoreDocs(amend,service,'resident');
  assert.deepEqual(docs.filter(d=>!d.optional).map(d=>d.id),['employment-contract']);
  assert.deepEqual(visibleUploadDocs(docs,coreIds,{}).map(d=>d.id),['core-other','employment-contract','certificate','pro-licence']);
  assert.ok(visibleUploadDocs(docs,coreIds,{offer:{name:'old-offer.pdf'}}).some(d=>d.id==='offer'));
}
const replacement=structureFor('emirates-id').actions.find(a=>a.id==='replace-id')!;
assert.deepEqual(replacement.documents.map(d=>[d.id,!!d.optional]),[['passport',false],['core-id',true]]);
assert.equal(withCoreDocs(replacement,'emirates-id','resident').docs.filter(d=>d.id==='core-id').length,1);

assert.equal(tileName({id:'x',ar:'صورة شخصية حديثة',en:'Recent Personal Photo'},'ar'),'صورة شخصية');
assert.equal(tileName({id:'x',ar:'نسخة الهوية الإماراتية إن وجدت',en:'Emirates ID Copy, if available'},'ar'),'الهوية');
assert.equal(tileName({id:'x',ar:'نسخة الهوية الإماراتية إن وجدت',en:'Emirates ID Copy, if available'},'en'),'Emirates ID');
assert.equal(tileName({id:'photo',ar:'صورة شخصية حديثة وفق معايير الهيئة؛ مختلفة عن صورة البطاقة الحالية عند التجديد',en:'Recent ICAO-compliant photo; different from the current card photo when renewing'},'ar'),'صورة شخصية');
assert.equal(tileName({id:'photo',ar:'صورة شخصية ملونة بخلفية بيضاء',en:'Colour Photo, White Background'},'en'),'Personal photo');
assert.equal(tileName({id:'core-other',ar:'مستندات أخرى',en:'Other documents'},'ar'),'مستندات أخرى');
console.log('core documents OK');
