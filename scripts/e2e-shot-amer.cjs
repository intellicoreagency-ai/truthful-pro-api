// Screenshots for review: a new Amer transaction (tourist visit visa) — required-document icons and the fees + our fee box.
const L=require('./lib.cjs');
const fs=require('node:fs');
const path=require('node:path');
const shots=process.env.SHOTS||'/tmp/shots';
fs.mkdirSync(shots,{recursive:true});
const next=p=>p.getByRole('button',{name:'التالي'}).first().click();
async function openFees(b,phone,main,branch,action){
  const p=await b.newPage({viewport:{width:390,height:844}});
  await L.login(p,phone,'971'+phone.slice(1));
  await p.getByRole('button',{name:'بدء معاملة'}).first().click();
  await p.getByText('اختر الخدمة الرئيسية',{exact:true}).first().click();
  await p.getByText(main,{exact:true}).first().click();
  if(branch)await p.getByText(branch,{exact:true}).last().click();
  await p.getByText(action,{exact:true}).last().click();
  await p.getByRole('button',{name:'متابعة'}).first().click();
  await next(p);
  const tiles=p.getByRole('button',{name:/^رفع /});
  await tiles.first().waitFor();
  const required=[];
  for(const tile of await tiles.all()){
    if(((await tile.textContent())??'').includes('*'))required.push(await tile.getAttribute('aria-label'));
  }
  for(const name of required){
    const [chooser]=await Promise.all([p.waitForEvent('filechooser'),p.getByRole('button',{name,exact:true}).first().click()]);
    await chooser.setFiles('doc.pdf');
  }
  await next(p);
  await p.getByRole('checkbox').last().click();
  await next(p);
  return p;
}
(async()=>{const b=await L.launch();const p=await b.newPage({viewport:{width:390,height:844}});
  await p.goto(L.APP);await L.login(p);
  await p.getByRole('button',{name:'بدء معاملة'}).first().click();await p.waitForTimeout(1200);
  await p.getByText('اختر الخدمة الرئيسية').first().click();await p.waitForTimeout(800);
  await p.getByText('الإقامة والتأشيرات',{exact:true}).first().click();await p.waitForTimeout(900);
  if(await p.getByText('الإقامة',{exact:true}).count()){await p.getByText('الإقامة',{exact:true}).last().click();await p.waitForTimeout(900)}
  await p.screenshot({path:path.join(shots,'0-pick.png'),fullPage:true});
  const act='تأشيرة زيارة سياحية (30 / 60 / 90 يوماً)';
  L.ok('new Amer transaction is listed',await p.getByText(act,{exact:true}).count()>0);
  await p.getByText(act,{exact:true}).last().click();await p.waitForTimeout(1800);
  await p.mouse.move(195,500);await p.mouse.wheel(0,700);await p.waitForTimeout(700);
  await p.screenshot({path:path.join(shots,'1-new-request-docs.png')});
  await L.typeInto(p.getByPlaceholder('الاسم كما في الهوية'),'منى العلي');await L.typeInto(p.getByPlaceholder('05XXXXXXXX'),'0529990011');
  await p.getByRole('button',{name:'متابعة'}).first().click();await p.waitForTimeout(1500);
  await p.getByRole('button',{name:'التالي'}).first().click();await p.waitForTimeout(900);
  const tiles=p.getByRole('button',{name:/^رفع /});await tiles.first().waitFor();
  await p.getByRole('button',{name:'رفع مستندات أخرى (اختياري)',exact:true}).waitFor();
  await p.screenshot({path:path.join(shots,'2-upload-tiles.png'),fullPage:true});
  L.ok('other documents is the only general upload offered',await p.getByRole('button',{name:'رفع مستندات أخرى (اختياري)',exact:true}).count()===1&&await p.getByRole('button',{name:/^رفع (الوكالات|كشف الحساب البنكي|عقد الإيجار \/ إيجاري)/}).count()===0);
  const req=[];console.log('tiles',await tiles.count());
  for(let k=0;k<await tiles.count();k++){const t=((await tiles.nth(k).textContent())??'').trim();if(t.includes('*'))req.push(await tiles.nth(k).getAttribute('aria-label'))}
  for(const name of req){const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.getByRole('button',{name,exact:true}).first().click()]);await fc.setFiles(/صورة شخصية/.test(name)?'photo.jpg':'doc.pdf');await p.waitForTimeout(700)}
  await p.screenshot({path:path.join(shots,'2b-uploaded.png')});console.log('required',req);
  await p.getByRole('button',{name:'التالي'}).first().click();await p.waitForTimeout(900);await p.getByRole('checkbox').last().click();
  await p.getByRole('button',{name:'التالي'}).first().click();await p.waitForTimeout(900);
  await p.mouse.wheel(0,500);await p.waitForTimeout(600);
  await p.screenshot({path:path.join(shots,'3-fees.png')});
  L.ok('visit-visa prices shown',await p.getByText(/1,480/).count()>0);
  await p.getByRole('button',{name:/^العملة: /}).click();await p.waitForTimeout(400);
  await p.getByRole('menuitem',{name:/دولار/}).click();await p.waitForTimeout(600);
  await p.screenshot({path:path.join(shots,'4-fees-usd.png')});
  L.ok('USD replaces AED (no side-by-side calculation)',await p.getByText('$403.00').count()>0&&await p.getByText(/AED 1,480$/).count()===0&&await p.getByText(/≈/).count()===0);
  await p.close();
  const ejari=await openFees(b,'0529990041','إيجاري',null,'تسجيل إيجاري سكني');
  const teamQuote=ejari.getByText(/بعد إرسال طلبك يرسل لك الفريق/);
  await teamQuote.waitFor();
  L.ok('residential Ejari uses a team quote while the outside fee is unverified',await ejari.getByText(/AED 5,000$/).count()===0);
  await teamQuote.scrollIntoViewIfNeeded();
  await ejari.screenshot({path:path.join(shots,'5-ejari-residential-quote.png')});
  await ejari.close();
  const permit=await openFees(b,'0529990042','الموارد البشرية والعمالة','عقود وتصاريح العمل','تعديل بيانات تصريح العمل');
  L.ok('work permit amendment shows AED 50 outside fee and AED 200 estimated total',await permit.getByText(/AED 50$/).count()>0&&await permit.getByText(/AED 200$/).count()>0);
  await permit.getByText(/AED 200$/).first().scrollIntoViewIfNeeded();
  await permit.screenshot({path:path.join(shots,'6-work-permit-fees.png')});
  const family=await openFees(b,'0529990043','الإقامة والتأشيرات','لمّ شمل العائلة','إصدار إقامة لفرد من العائلة');
  await family.getByText(/AED 3,194$/).first().waitFor();
  L.ok('family visa shows government fee, clearance fee and total on separate rows (owner sheet, 11 Dec)',
    await family.getByText('الرسوم الحكومية',{exact:true}).count()>0&&await family.getByText('أجور التخليص',{exact:true}).count()>0
    &&await family.getByText(/AED 958$/).count()>0&&await family.getByText(/AED 4,152$/).count()>0&&await family.getByText(/AED 1,906$/).count()>0);
  await family.getByText(/AED 3,194$/).first().scrollIntoViewIfNeeded();
  await family.screenshot({path:path.join(shots,'7-family-visa-fees.png')});
  await family.close();
  await b.close()})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
