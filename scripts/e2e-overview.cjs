// Phase 3 acceptance: the owner's home shows operations, documents to review (accept in one click), finance in AED and sales;
// the request list filters newcomers (visitor); request details never show raw field keys. LOCAL TEST DATA ONLY (scripts/e2e-run.sh).
const fs=require('fs');const {launch,ok,J,webhook,B,owner,dashLogin}=require('./lib.cjs');
const shots=process.env.SHOTS||'';
async function customer(n,status){
 const phone='+9715299900'+n,intl='9715299900'+n;
 const st=(await J('POST','/v1/auth/wa/start',{phone})).j;await webhook(intl,st.code);
 const tok=(await J('POST','/v1/auth/wa/poll',{phone,challengeId:st.challengeId,pollToken:st.pollToken})).j.accessToken;
 await J('PATCH','/v1/me',{email:`c${n}@example.test`},tok);
 const fields=status?{'applicant-status':status,notes:'اتصلوا بعد الظهر'}:{};
 const rq=(await J('POST','/v1/requests',{serviceId:'residency-individuals',data:{name:'عميل '+n,phone:'05299900'+n,title:{ar:'إصدار إقامة',en:'Issue residency'},fields}},tok)).j.id;
 await J('PATCH',`/v1/requests/${rq}`,{status:'submitted'},tok);
 return {tok,rq};
}
(async()=>{
 const v=await customer('11','visitor'),r=await customer('12','resident');await customer('13',null);
 ok('server refuses an unknown applicant status',(await J('POST','/v1/requests',{serviceId:'emirates-id',data:{fields:{'applicant-status':'tourist'}}},v.tok)).s===400);
 const o=await owner();
 // the owner asks the newcomer for a passport copy; the upload cannot be confirmed automatically (no reader here) -> review
 await J('POST',`/staff/v1/requests/${v.rq}/status`,{status:'review',overrideReason:'test: fee paid at the counter'},o.token);
 await J('POST',`/staff/v1/requests/${v.rq}/missing`,{items:[{labelAr:'صورة الجواز',labelEn:'Passport copy'}]},o.token);
 const mid=(await J('GET',`/v1/requests/${v.rq}`,undefined,v.tok)).j.missing[0].id;
 const up=await fetch(`${B}/v1/requests/${v.rq}/files?missingId=${mid}`,{method:'PUT',headers:{authorization:'Bearer '+v.tok,'x-file-name':encodeURIComponent('passport.pdf')},body:fs.readFileSync('doc.pdf')}).then(x=>x.json());
 ok('the replacement waits for review',up.check==='review');

 const b=await launch();const p=await (await b.newContext({viewport:{width:1440,height:1000},deviceScaleFactor:1})).newPage();
 const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>d.accept());
 await dashLogin(p,o.secret);await p.waitForTimeout(1500);
 ok('home has the three sections',await p.getByRole('heading',{name:/العمليات/}).count()>0&&await p.getByRole('heading',{name:/المالية/}).count()>0&&await p.getByRole('heading',{name:/المبيعات/}).count()>0);
 ok('amounts are labelled in dirham',(await p.getByText('المبالغ بالدرهم الإماراتي').count())>0);
 ok('the document to review is listed',await p.locator('.doc-row').count()===1);
 if(shots)await p.screenshot({path:shots+'/p3-overview.png',fullPage:true});
 await p.locator('.doc-row').getByRole('button',{name:'اعتماد'}).click();await p.waitForTimeout(1500);
 ok('accepting it clears the list',await p.locator('.doc-row').count()===0&&(await p.getByText('اعتُمد المستند.').count())>0);
 const after=(await J('GET',`/v1/requests/${v.rq}`,undefined,v.tok)).j;
 ok('the request is back in review for the customer',after.request.status==='review');

 await p.locator('.bar-row',{hasText:'وافد'}).click();await p.waitForTimeout(1500);
 const items=await p.locator('button.item').allInnerTexts();
 ok('newcomers filter lists only the visitor',items.length===1&&items[0].includes('عميل 11')&&items[0].includes('وافد'));
 await p.locator('button.item').first().click();await p.waitForTimeout(1500);
 const detail=await p.locator('.main').innerText();
 ok('field names are translated, never raw keys',detail.includes('صفة المتقدم')&&detail.includes('ملاحظات العميل')&&!detail.includes('applicant-status')&&!detail.includes('unpriced')&&!/\bnotes\b/.test(detail));
 ok('the accepted document shows "accepted by team"',detail.includes('اعتمده الفريق'));
 if(shots)await p.screenshot({path:shots+'/p3-detail.png',fullPage:true});
 ok('no page errors',errs.length===0);if(errs.length)console.log(errs);
 await b.close();
})().catch(e=>{console.error(e);process.exit(1)});
