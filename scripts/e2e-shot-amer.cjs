// Screenshots for review: a new Amer transaction (tourist visit visa) — required-document icons and the fees + our fee box.
const L=require('./lib.cjs');
(async()=>{const b=await L.launch();const p=await b.newPage({viewport:{width:390,height:844}});
  await p.goto(L.APP);await L.login(p);
  await p.getByRole('button',{name:'بدء معاملة'}).first().click();await p.waitForTimeout(1200);
  await p.getByText('اختر الخدمة الرئيسية').first().click();await p.waitForTimeout(800);
  await p.getByText('الإقامة والتأشيرات',{exact:true}).first().click();await p.waitForTimeout(900);
  if(await p.getByText('الإقامة',{exact:true}).count()){await p.getByText('الإقامة',{exact:true}).last().click();await p.waitForTimeout(900)}
  await p.screenshot({path:'/tmp/shots/0-pick.png',fullPage:true});
  const act='تأشيرة زيارة سياحية (30 / 60 / 90 يوماً)';
  L.ok('new Amer transaction is listed',await p.getByText(act,{exact:true}).count()>0);
  await p.getByText(act,{exact:true}).last().click();await p.waitForTimeout(1800);
  await p.mouse.move(195,500);await p.mouse.wheel(0,700);await p.waitForTimeout(700);
  await p.screenshot({path:'/tmp/shots/1-new-request-docs.png'});
  await L.typeInto(p.getByPlaceholder('الاسم كما في الهوية'),'منى العلي');await L.typeInto(p.getByPlaceholder('05XXXXXXXX'),'0529990011');
  await p.getByRole('button',{name:'متابعة'}).first().click();await p.waitForTimeout(1500);
  await p.getByRole('button',{name:'التالي'}).first().click();await p.waitForTimeout(900);
  await p.screenshot({path:'/tmp/shots/2-upload-tiles.png',fullPage:true});
  const tiles=p.getByRole('button',{name:/^رفع /});await tiles.first().waitFor();const req=[];console.log('tiles',await tiles.count());
  for(let k=0;k<await tiles.count();k++){const t=((await tiles.nth(k).textContent())??'').trim();if(t.includes('*'))req.push(await tiles.nth(k).getAttribute('aria-label'))}
  const fs=require('fs');fs.writeFileSync('/tmp/shots/doc.pdf','%PDF-1.4\n%%EOF');
  for(const name of req){const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.getByRole('button',{name,exact:true}).first().click()]);await fc.setFiles(/صورة شخصية/.test(name)?'/tmp/shots/photo.jpg':'/tmp/shots/doc.pdf');await p.waitForTimeout(700)}
  await p.screenshot({path:'/tmp/shots/2b-uploaded.png'});console.log('required',req);
  await p.getByRole('button',{name:'التالي'}).first().click();await p.waitForTimeout(900);await p.getByRole('checkbox').last().click();
  await p.getByRole('button',{name:'التالي'}).first().click();await p.waitForTimeout(900);
  await p.mouse.wheel(0,500);await p.waitForTimeout(600);
  await p.screenshot({path:'/tmp/shots/3-fees.png'});
  L.ok('visit-visa prices shown',await p.getByText(/1,480/).count()>0);
  await p.getByRole('button',{name:/^العملة: /}).click();await p.waitForTimeout(400);
  await p.getByRole('menuitem',{name:/دولار/}).click();await p.waitForTimeout(600);
  await p.screenshot({path:'/tmp/shots/4-fees-usd.png'});
  L.ok('USD replaces AED (no side-by-side calculation)',await p.getByText('$403.00').count()>0&&await p.getByText(/AED 1,480$/).count()===0&&await p.getByText(/≈/).count()===0);
  await b.close()})().catch(e=>{console.error(e);process.exit(1)});
