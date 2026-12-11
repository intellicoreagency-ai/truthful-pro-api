// Review screenshots: sign-in screen with Apple / Google / fingerprint, and the "coming soon" note.
const L=require('./lib.cjs');const fs=require('node:fs');const dir='/tmp/shots/login';fs.mkdirSync(dir,{recursive:true});
(async()=>{const b=await L.launch();const p=await b.newPage({viewport:{width:390,height:844}});
  await p.goto(L.APP);await p.waitForTimeout(2500);
  for(const name of ['تسجيل الدخول','الدخول']){const x=p.getByText(name,{exact:true});if(await x.count()){await x.first().click().catch(()=>{});break}}
  await p.waitForTimeout(1500);await p.mouse.move(195,500);await p.mouse.wheel(0,500);await p.waitForTimeout(800);
  await p.screenshot({path:dir+'/1-login.png'});
  L.ok('Apple, Google and fingerprint buttons on sign-in',await p.getByRole('button',{name:'Apple'}).count()>0&&await p.getByRole('button',{name:'Google'}).count()>0&&await p.getByRole('button',{name:'البصمة'}).count()>0);
  await p.getByRole('button',{name:'Google'}).click();await p.waitForTimeout(500);
  L.ok('Google says coming soon until the backend is ready',await p.getByText(/متاح قريباً/).count()>0);
  await p.screenshot({path:dir+'/2-soon.png'});
  await b.close()})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
