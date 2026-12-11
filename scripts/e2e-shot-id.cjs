// Review screenshots: Emirates ID details (no prices), its fees tab, and the master buttons.
const L=require('./lib.cjs');const fs=require('node:fs');const dir='/tmp/shots/id';fs.mkdirSync(dir,{recursive:true});
(async()=>{const b=await L.launch();const p=await b.newPage({viewport:{width:390,height:844}});
  const shot=async n=>{await p.waitForTimeout(900);await p.screenshot({path:`${dir}/${n}.png`})};
  await p.goto(L.APP);await L.login(p);await p.getByRole('tab',{name:'الخدمات'}).click();await p.waitForTimeout(900);
  await p.getByText('الهوية الإماراتية',{exact:true}).first().click();await p.waitForTimeout(1200);
  await shot('1-details');await p.mouse.move(195,500);await p.mouse.wheel(0,700);await shot('2-details-scrolled');
  L.ok('details tab shows no prices',await p.getByText(/AED/).count()===0);
  await p.mouse.wheel(0,-3000);await p.waitForTimeout(500);
  await p.getByText('الرسوم والمدة').first().click();await p.waitForTimeout(800);await shot('3-fees');
  L.ok('fees tab: ID update 275 + 150',await p.getByText(/AED 275/).count()>0&&await p.getByText(/AED 150/).count()>0);
  await p.mouse.wheel(0,900);await shot('4-fees-scrolled');
  await p.getByText('تحديث الهاتف والبريد والعنوان',{exact:true}).first().click();await p.waitForTimeout(1500);await p.mouse.wheel(0,700);await shot('5-wizard-next');
  await b.close()})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
