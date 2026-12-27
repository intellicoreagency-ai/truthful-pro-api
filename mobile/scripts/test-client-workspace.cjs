const ts=require('typescript'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../src/clientModel.ts'),'utf8');const result=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}});const m={exports:{}};new Function('module','exports',result.outputText)(m,m.exports);const x=m.exports;
const [review,completed]=x.demoRequests();assert.equal(x.total(review),85000);assert.equal(x.total(completed),37000);assert.equal(x.remaining(review),0);assert.equal(x.remaining({...review,money:{...review.money,paid:70000}}),15000);assert.equal(x.remaining({...review,money:{...review.money,refunded:10000}}),10000);
assert.throws(()=>x.confirmReceipt(review));assert.throws(()=>x.confirmReceipt(completed));const delivered={...completed,files:[{id:'f',kind:'final'}]};const ack=x.confirmReceipt(delivered);assert.ok(ack.acknowledgedAt);assert.equal(x.confirmReceipt(ack).events.length,ack.events.length);
assert.equal(x.canSendMissing(review),false);const supplied={...review,files:review.missing.map(d=>({id:d.id})),missing:review.missing.map(d=>({...d,replacement:d.id}))};assert.equal(x.canSendMissing(supplied),true);assert.equal(x.canSendMissing({...supplied,status:'review'}),false);assert.equal(x.canSendMissing({...supplied,files:[]}),false);
assert.equal(x.validateFile('passport.PDF','application/pdf',1024),'application/pdf');assert.throws(()=>x.validateFile('x.exe','application/pdf',1024));assert.throws(()=>x.validateFile('x.pdf','image/png',1024));assert.throws(()=>x.validateFile('x.pdf','application/pdf',6*1024*1024));assert.throws(()=>x.validateFile('x.pdf','application/pdf',0));
assert.doesNotThrow(()=>x.validateFileSignature('image/jpeg',Uint8Array.of(255,216,255,224)));
assert.throws(()=>x.validateFileSignature('image/jpeg',Uint8Array.of(137,80,78,71)));
assert.throws(()=>x.validateFileSignature('image/png',Uint8Array.of(137,80,78,71)));

const at=new Date('2026-11-20T00:00:00Z');assert.equal(x.classifyExpiry('passport','2027-05-19',{requiresValid:true,minimumMonths:6},at),'not-eligible');assert.equal(x.classifyExpiry('passport','2027-05-20',{requiresValid:true,minimumMonths:6},at),'eligible');assert.equal(x.classifyExpiry('id','2020-01-01',{requiresValid:false},at),'allowed');assert.equal(x.classifyExpiry('id','2020-01-01',{requiresValid:true},at),'not-eligible');assert.equal(x.classifyExpiry('id','2026-02-30',{requiresValid:true},at),'manual-review');assert.equal(x.classifyExpiry('id',undefined,{requiresValid:true},at),'manual-review');assert.equal(x.classifyExpiry('passport','2027-02-28',{requiresValid:true,minimumMonths:6},new Date('2026-08-31T00:00:00Z')),'eligible');
assert.equal(x.renewalDue(completed),true);assert.equal(x.renewalDue({...completed,status:'draft'}),false);assert.ok(!x.shareSummary(review,'en',false).includes('850'));assert.ok(x.shareSummary(review,'en',true).includes('850'));assert.equal(x.steps.length,5);
console.log('PASS: financial arithmetic, receipt guards/idempotence, missing-document guards, file limits, expiry rules, privacy and renewal filters.');

assert.equal(x.phoneDigits('٠٥٠۱۲۳۴۵۶۷'),'0501234567');assert.equal(x.applicantAge('2008-11-21',new Date('2026-11-20')),17);assert.equal(x.applicantAge('2008-11-20',new Date('2026-11-20')),18);assert.equal(x.applicantAge('2026-02-30'),null);assert.equal(x.applicantAge('2030-01-01',new Date('2026-11-20')),null);

// UAE calendar day used by the dashboard date filter (stored timestamps are UTC).
assert.equal(x.dubaiDay('2026-11-19T20:30:00Z'),'2026-11-20');assert.equal(x.dubaiDay('2026-11-19T19:59:59Z'),'2026-11-19');
// Native persistence must be synchronous (SDK 58 File.write/copy return promises) so failures are caught and saves stay ordered.
for(const f of ['../src/clientStorage.ts','../src/accountStorage.ts']){const src=fs.readFileSync(path.join(__dirname,f),'utf8');assert.ok(!/(new File\([^)]*\)|dataFile\(\))\.write\(/.test(src),f+': use writeSync, not unawaited File.write()');assert.ok(!/(?<!await )new File\(a\.uri\)\.copy\(/.test(src),f+': native copy must be awaited');}
console.log('PASS: UAE day boundaries and native persistence guards.');

// Date picker limits use the same UTC calendar day as both age validators, with no time-zone round trip in the stored value.
const birthDateSource=fs.readFileSync(path.join(__dirname,'../src/request/birthDate.ts'),'utf8');
const birthDateModule={exports:{}};
const birthDateJs=ts.transpileModule(birthDateSource,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
new Function('module','exports',birthDateJs)(birthDateModule,birthDateModule.exports);
const {calendarDay,isoCalendarDate,lastBirthDay,lastBirthMonth}=birthDateModule.exports;
const today=calendarDay(new Date('2026-12-27T21:00:00Z'));
assert.equal(isoCalendarDate(today),'2026-12-27');
assert.equal(lastBirthMonth(2026,today),12);
assert.equal(lastBirthMonth(2027,today),0);
assert.equal(lastBirthDay(2026,12,today),27);
assert.equal(lastBirthDay(2000,2,today),29);
assert.equal(lastBirthDay(1900,2,today),28);
assert.equal(lastBirthDay(2025,4,today),30);
assert.equal(x.applicantAge(isoCalendarDate({year:2008,month:12,day:27}),new Date('2026-12-27')),18);
assert.equal(x.applicantAge(isoCalendarDate({year:2008,month:12,day:28}),new Date('2026-12-27')),17);
console.log('PASS: date selection preserves the ISO day, leap years and the 18th birthday boundary.');
