// Cycle acceptance: the customer submits in the app UI -> the team reviews and asks for a document (staff API) -> the customer answers in
// the app -> the team prices it, the customer APPROVES the quotation in the app (that issues the invoice) -> the team files with the authority,
// completes and publishes the delivery -> the customer sees each change and confirms receipt -> the server records the acknowledgement.
// LOCAL TEST DATA ONLY. Run through scripts/e2e-run.sh (fresh DB, wrangler dev :8788, app web preview :8767).
const fs=require('fs');const {launch,ok,J,owner,login,newRequestUI,wizardSubmit,myRequests,B}=require('./lib.cjs');
const path=require('node:path');
const shots=process.env.SHOTS;
async function openNotifications(p){
 await p.getByText('الرئيسية',{exact:true}).last().click();
 await p.getByRole('button',{name:/^الإشعارات/}).first().click();
}
(async()=>{
 const own=(await owner()).token;
 const b=await launch();const p=await (await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:1})).newPage();
 const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await login(p,'0529990011','971529990011','منى العلي');
 const cookie=(await p.context().cookies()).find(c=>c.name==='__Host-tp-customer');
 ok('browser session refresh token is Secure, HttpOnly and SameSite Strict',!!cookie&&cookie.secure&&cookie.httpOnly&&cookie.sameSite==='Strict');
 ok('browser storage contains a marker only',await p.evaluate(()=>sessionStorage.getItem('tp.web.refresh')==='web-session'&&!localStorage.getItem('tp.web.refresh')&&!document.cookie.includes('__Host-tp-customer')));
 await p.reload();await p.getByRole('button',{name:'بدء معاملة'}).first().waitFor();
 ok('reload restores authenticated session from cookie',true);
 await newRequestUI(p,{name:'منى العلي',phone:'0529990011',notes:'ملاحظة من شاشة الطلب الجديد'});
 ok('New Request hands over to the shared request flow with the typed notes',(await p.locator('textarea').first().inputValue().catch(()=>''))==='ملاحظة من شاشة الطلب الجديد');
 await wizardSubmit(p);
 const list=(await J('GET','/staff/v1/requests',undefined,own)).j.requests;const rid=list[0]?.id;
 ok('the team queue receives the submitted request',!!rid&&list[0].status==='submitted');
 const det0=(await J('GET',`/staff/v1/requests/${rid}`,undefined,own)).j;
 ok('the request carries the notes and both uploaded files',JSON.stringify(det0.request.data??'').includes('ملاحظة من شاشة الطلب الجديد')&&det0.files.length===2);
 // ---- the team reviews and asks for a document ----
 await J('POST',`/staff/v1/requests/${rid}/status`,{status:'review',expectedAt:'2026-12-10',overrideReason:'test: fee paid at the counter'},own);
 await J('POST',`/staff/v1/requests/${rid}/missing`,{items:[{labelAr:'صورة الإقامة الحالية',labelEn:'Current residence copy',noteAr:'الصورة غير واضحة',noteEn:'Unclear'}]},own);
 await myRequests(p);
 let t=await p.locator('body').innerText();ok('the customer sees that action is needed',t.includes('مطلوب منك')||t.includes('تحتاج إجراء')||t.includes('إرسال المستندات'));
 await openNotifications(p);
 await p.getByRole('button',{name:/طلب الفريق مستندات إضافية/}).waitFor();
 ok('notifications show the missing-document action',await p.getByRole('button',{name:/طلب الفريق مستندات إضافية/}).count()===1);
 await myRequests(p);
 await p.getByText('إرسال المستندات',{exact:true}).first().click();await p.waitForTimeout(1500);
 t=await p.locator('body').innerText();ok('the missing-documents screen shows the team request and note',t.includes('صورة الإقامة الحالية')&&t.includes('الصورة غير واضحة'));
 const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.getByText('اضغط لرفع الملف').first().click()]);await fc.setFiles('photo.jpg');await p.waitForTimeout(1200);
 await p.getByText('إرسال المستندات للاستكمال').first().click();await p.waitForTimeout(4500);
 let after=(await J('GET',`/staff/v1/requests/${rid}`,undefined,own)).j;
 // no document reader in local runs: the replacement waits for a person, who accepts it
 const waiting=after.files.filter(f=>f.match_status==='review').pop(); // the newest one is the reply
 ok('the customer reply is stored and waits for the team to confirm it',after.request.status==='needs_documents'&&!!waiting&&after.files.length===3);
 await J('POST',`/staff/v1/requests/${rid}/files/${waiting.id}/accept`,{},own);
 after=(await J('GET',`/staff/v1/requests/${rid}`,undefined,own)).j;
 ok('accepting it returns the request to review and resolves the item',after.request.status==='review'&&after.missing.every(m=>m.resolved_at));
 // ---- the team prices it; the customer approves the quotation in the app ----
 const q=(await J('POST',`/staff/v1/requests/${rid}/quotes`,{items:[{kind:'service_fee',descriptionAr:'أتعاب الشركة',descriptionEn:'Company fee',amountFils:50000}]},own)).j;
 const sent=await J('POST',`/staff/v1/quotes/${q.id}/issue`,{},own);
 ok('the team sends a quotation (no invoice yet)',sent.s===201&&/^T-QUO-/.test(sent.j.number)&&!(await J('GET',`/staff/v1/requests/${rid}/finance`,undefined,own)).j.documents.some(d=>d.doc_type==='invoice'&&d.related_id===q.id)); // the fixed 150 fee is auto-invoiced at submit; this quotation must not be
 await myRequests(p);await openNotifications(p);
 const quoteAlert=p.getByRole('button',{name:/عرض سعر جديد بانتظار موافقتك/});
 await quoteAlert.waitFor();
 const quoteBox=await quoteAlert.boundingBox();
 ok('the quote notification meets the phone touch target',quoteBox?.width>=44&&quoteBox?.height>=44);
 if(shots)await p.screenshot({path:path.join(shots,'phase-b-quote-alert.png')});
 await quoteAlert.click();await p.getByRole('button',{name:'أوافق على عرض السعر'}).first().waitFor();
 ok('the app asks the customer to approve the quotation',(await p.locator('body').innerText()).includes('عرض سعر بانتظار موافقتك'));
 await p.getByRole('button',{name:'أوافق على عرض السعر'}).first().click();await p.waitForTimeout(3500);
 const fin=(await J('GET',`/staff/v1/requests/${rid}/finance`,undefined,own)).j;
 ok('approving in the app issues the invoice from that quotation',fin.quotes[fin.quotes.length-1].status==='accepted'&&fin.documents.some(d=>d.doc_type==='invoice'&&/^T-INV-/.test(d.number))&&fin.totals.total===50000);
 await p.getByText('إبلاغ عن دفعة (تحويل بنكي)',{exact:true}).click();
 await p.getByLabel('المبلغ',{exact:true}).fill('500');
 await p.getByLabel('مرجع التحويل',{exact:true}).fill('PHASE-B-TEST-500');
 const [proof]=await Promise.all([p.waitForEvent('filechooser'),p.getByText('اختيار إثبات التحويل',{exact:true}).click()]);
 await proof.setFiles('photo.jpg');
 const [reported]=await Promise.all([p.waitForResponse(res=>res.request().method()==='POST'&&res.url().endsWith('/payments')),p.getByText('إرسال للتحقق',{exact:true}).click()]);
 ok('the customer can report the full payment from the app',reported.ok());
 const payment=(await J('GET',`/staff/v1/requests/${rid}/finance`,undefined,own)).j.payments[0];
 await J('POST',`/staff/v1/payments/${payment.id}/approve`,{},own);
 const paid=(await J('GET',`/staff/v1/requests/${rid}/finance`,undefined,own)).j;
 ok('verifying the payment settles the full invoice',paid.totals.paid===50000&&paid.totals.remaining===0);
 // ---- the team files with the authority, completes and delivers ----
 for(const status of ['ready_for_authority','authority','decision','completed']){
   const moved=await J('POST',`/staff/v1/requests/${rid}/status`,{status,reference:'AUTH-2026-0042'},own);
   ok('the paid request progresses to '+status,moved.s===200);
 }
 await fetch(`${B}/staff/v1/requests/${rid}/files?kind=final`,{method:'PUT',headers:{authorization:'Bearer '+own,'x-file-name':encodeURIComponent('emirates-id.pdf'),'x-file-label':encodeURIComponent('الهوية الإماراتية الجديدة')},body:fs.readFileSync('doc.pdf')});
 await J('POST',`/staff/v1/requests/${rid}/deliveries/publish`,{},own);
 await myRequests(p);
 t=await p.locator('body').innerText();ok('the customer sees the request completed',t.includes('منجزة')||t.includes('مكتمل'));
 await p.getByText('تفاصيل الطلب',{exact:true}).first().click();await p.waitForTimeout(1800);
 ok('the delivery file is listed with its label',(await p.locator('body').innerText()).includes('الهوية الإماراتية الجديدة'));
 await p.getByText(/تأكيد استلام|تأكيد الاستلام/).last().click();await p.waitForTimeout(3500);
 const fin2=(await J('GET',`/staff/v1/requests/${rid}`,undefined,own)).j;
 ok('the server records the acknowledgement of delivery version 1',fin2.work?.delivery?.state==='received'&&fin2.work.delivery.version===1);
 await myRequests(p);await openNotifications(p);
 await p.getByRole('button',{name:/\. منجزة$/}).waitFor();
 ok('the completed status reaches notifications',true);
 await p.getByRole('button',{name:'رجوع إلى حسابي'}).click();
 await p.getByRole('button',{name:'المستندات المحفوظة',exact:true}).click();
 const delivered=p.getByRole('button',{name:'فتح المستند: emirates-id.pdf',exact:true});
 await delivered.waitFor();
 const fileBox=await delivered.boundingBox();
 ok('a previously delivered file is visible and has a phone-size target',fileBox?.width>=44&&fileBox?.height>=44);
 if(shots)await p.screenshot({path:path.join(shots,'phase-b-account-documents.png')});
 const [download]=await Promise.all([p.waitForResponse(response=>/\/v1\/files\/[^/]+$/.test(response.url())),delivered.click()]);
 ok('opening from My Account uses the authenticated download',download.ok());
 await p.getByRole('button',{name:'رجوع إلى حسابي'}).click();
 await p.getByRole('button',{name:'اللغة',exact:true}).last().click();
 await p.getByRole('radio',{name:'English',exact:true}).click();
 await p.getByRole('button',{name:'Back to My Account'}).click();
 await p.getByRole('button',{name:'Saved Documents',exact:true}).click();
 await p.getByRole('button',{name:'Open document: emirates-id.pdf',exact:true}).waitFor();
 ok('the English account opens the same document list',true);
 if(shots)await p.screenshot({path:path.join(shots,'phase-b-account-documents-en.png')});
 await p.getByRole('button',{name:'Back to My Account'}).click();
 await p.getByRole('button',{name:'Security & Privacy',exact:true}).click();
 await p.getByRole('button',{name:'Sign out',exact:true}).click();
 // Sign-out button has no confirmation dialog.
 await p.getByRole('button',{name:/Create.*account|Sign in/i}).first().waitFor();
 ok('sign out expires the refresh cookie and clears session marker',!(await p.context().cookies()).some(c=>c.name==='__Host-tp-customer')&&await p.evaluate(()=>!sessionStorage.getItem('tp.web.refresh')));
 ok('no page errors in the app',errs.length===0);if(errs.length)console.log(errs.slice(0,3));
 await b.close()})().catch(e=>{console.error('FAIL',e.message.slice(0,300));process.exit(1)});
