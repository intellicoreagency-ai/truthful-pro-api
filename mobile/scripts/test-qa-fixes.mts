// Staging QA fixes (24 Dec 2026): upload validation codes, sample totals, no duplicate legal-translation action.
import assert from 'node:assert/strict';
import {validateFile,validateFileSignature,demoRequests,total,migrateLegacyAction} from '../src/clientModel.ts';
import {structureFor} from '../src/serviceDetails.ts';

// Format vs size vs empty are distinct, so the UI can say exactly what is wrong.
assert.throws(()=>validateFile('passport.txt','text/plain',100),/format/);
assert.throws(()=>validateFile('passport.pdf','application/pdf',6*1024*1024),/size/);
assert.throws(()=>validateFile('passport.pdf','application/pdf',0),/empty/);
assert.equal(validateFile('passport.pdf','application/pdf',1024),'application/pdf');
assert.throws(()=>validateFileSignature('application/pdf',new TextEncoder().encode('not a pdf') ),/format/);
validateFileSignature('application/pdf',new TextEncoder().encode('%PDF-1.7'));

// Sample requests: displayed line items (gov + company + other + tax) sum to the total and to paid.
for(const r of demoRequests()){
  const lines=r.money.government+r.money.handling+r.money.extra+r.money.tax;
  assert.equal(lines,total(r),`${r.id}: line items must sum to total`);
  assert.equal(total(r),r.money.paid,`${r.id}: sample is paid in full`);
}

// Legal translation for individuals is one transaction, not two identical options.
const actions=structureFor('legal-translation-individuals')!.actions.map(a=>a.id);
assert.deepEqual(actions,['translate-legal']);
// Old drafts saved under the retired duplicate action migrate without losing any data.
const legacy={id:'d1',serviceId:'legal-translation-individuals',actionId:'translate-official',status:'draft',fields:{target:'en'},files:[{id:'f1'}],pricing:{case:1,pages:3},title:{ar:'x',en:'Translate an Official Document'}};
const migrated=migrateLegacyAction(legacy);
assert.equal(migrated.actionId,'translate-legal');
assert.deepEqual({...migrated,actionId:legacy.actionId},legacy,'all other draft data preserved');
assert.equal(migrateLegacyAction(migrated),migrated,'idempotent');
assert.equal(migrateLegacyAction({...legacy,serviceId:'legal-translation-companies'}).actionId,'translate-official','alias is scoped to individuals');
console.log('PASS: upload format/size/empty codes, sample totals sum to paid, single legal-translation action, legacy draft migration.');
