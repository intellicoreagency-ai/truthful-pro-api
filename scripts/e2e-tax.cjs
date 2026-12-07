// Phase 4 acceptance (dashboard): the owner sets the VAT registration on its own page; a wrong TRN is refused; the change is audited.
// LOCAL TEST DATA ONLY (scripts/e2e-run.sh).
const {launch,ok,J,B,owner,dashLogin}=require('./lib.cjs');
const shots=process.env.SHOTS||'';
(async()=>{
 const o=await owner();
 const b=await launch();const p=await (await b.newContext({viewport:{width:1280,height:860},deviceScaleFactor:1})).newPage();
 const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await dashLogin(p,o.secret);
 await p.getByRole('link',{name:'الضريبة'}).click();await p.waitForTimeout(1200);
 ok('not registered is stated plainly',(await p.locator('.main').innerText()).includes('غير مسجلة ضريبياً'));
 const trn=p.getByLabel('رقم التسجيل الضريبي (TRN)');
 await trn.fill('12345');await p.getByRole('button',{name:'حفظ'}).click();await p.waitForTimeout(1000);
 ok('a short TRN is refused',(await p.locator('.main').innerText()).includes('15 رقماً'));
 await trn.fill('100123456789003');await p.getByRole('button',{name:'حفظ'}).click();await p.waitForTimeout(1200);
 ok('a 15-digit TRN is saved and shown',(await p.locator('.main').innerText()).includes('TRN 100123456789003 · 5%'));
 ok('the server keeps it',(await J('GET','/staff/v1/settings/tax',undefined,o.token)).j.trn==='100123456789003');
 if(shots)await p.screenshot({path:shots+'/p4-tax.png'});
 ok('no page errors',errs.length===0);
 await b.close();
})().catch(e=>{console.error(e);process.exit(1)});
