// Review screenshots: home, services, a service's details, the payment step, the account; Arabic then English.
const L=require('./lib.cjs');
const fs=require('node:fs');
const shots=process.env.SHOTS||'/tmp/shots/tour';
fs.mkdirSync(shots,{recursive:true});
(async()=>{const b=await L.launch();const p=await b.newPage({viewport:{width:390,height:844}});
  const shot=async n=>{await p.waitForTimeout(900);await p.screenshot({path:`${shots}/${n}.png`})};
  await p.goto(L.APP);await L.login(p);await shot('ar-1-home');
  await p.mouse.move(195,500);await p.mouse.wheel(0,900);await shot('ar-2-home-scrolled');
  await p.getByRole('tab',{name:'الخدمات'}).click();await shot('ar-3-services');
  for(const t of ['خدمات الأفراد','الإقامة والتأشيرات']){const x=p.getByText(t,{exact:true});if(await x.count()){await x.first().click();await p.waitForTimeout(700)}}
  await shot('ar-3b-catalogue');await p.getByText('لم شمل العائلة',{exact:true}).first().click({timeout:8000}).catch(e=>console.log('nofamily',e.message.slice(0,80)));await shot('ar-4-family');
  await p.mouse.wheel(0,900);await shot('ar-5-family-scrolled');
  await p.getByRole('tab',{name:'حسابي'}).click();await shot('ar-6-account');
  await p.getByRole('tab',{name:'الرئيسية'}).click();
  await p.getByRole('button',{name:/اللغة|Language/}).first().click().catch(()=>{});await p.waitForTimeout(500);
  await p.getByText('English',{exact:true}).first().click().catch(()=>{});await shot('en-1-home');
  await p.keyboard.press('Escape').catch(()=>{});await p.getByRole('tab',{name:'Services'}).click();await shot('en-2-services');
  await p.getByRole('tab',{name:'My Account'}).click();await shot('en-3-account');
  await b.close()})().catch(e=>{console.error(e);process.exit(1)});
