// Shared helpers for the local browser acceptance scripts (scripts/e2e-*.cjs). LOCAL TEST DATA ONLY: they talk to `wrangler dev`
// on :8788 and the app's web preview on :8767, sign in through a signed fake WhatsApp webhook (WA_APP_SECRET=e2e-secret), and never
// contact Meta, a payment provider or any real service. Run them with scripts/e2e-run.sh, which prepares everything.
const crypto=require('crypto');const fs=require('fs');const path=require('path');
const B='http://localhost:8788',APP='http://localhost:8767';

// Browser: Playwright's own Chromium when installed, otherwise the system Chrome (CHROME_PATH or /usr/bin/google-chrome).
function pw(){for(const m of['playwright','playwright-core',path.join(__dirname,'..','dashboard','node_modules','playwright'),path.join(__dirname,'..','dashboard','node_modules','playwright-core')]){try{return require(m)}catch{}}throw new Error('Playwright not found: run npm ci in dashboard/ (or npm i -g playwright)')}

// Daily staff sign-in is biometric only; the code/WhatsApp/first-sign-in tabs sit behind the recovery link.
globalThis.recover=async(p)=>{const l=p.getByRole('button',{name:/لا أستطيع استعمال البصمة/});if(await l.count())await l.click()};
exports.launch=async()=>{const {chromium}=pw();const exe=process.env.CHROME_PATH||(fs.existsSync('/usr/bin/google-chrome')?'/usr/bin/google-chrome':undefined);
  try{return await chromium.launch(exe?{executablePath:exe,args:['--no-sandbox']}:{})}catch(e){if(!exe)throw e;return chromium.launch()}};

// Assertions: print PASS/FAIL and fail the process at the end (never stops early, so one run shows every problem).
exports.ok=(label,cond)=>{console.log((cond?'PASS ':'FAIL ')+label);if(!cond)process.exitCode=1};

// API helpers
exports.J=(m,p,b,t,extra={})=>fetch(B+p,{method:m,headers:{'content-type':'application/json',...(t?{authorization:'Bearer '+t}:{}),...extra},body:b===undefined?undefined:JSON.stringify(b)}).then(async r=>({s:r.status,j:await r.json().catch(()=>({}))}));
function unb32(s){const A='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';let bits=0,v=0;const o=[];for(const c of s){v=(v<<5)|A.indexOf(c);bits+=5;if(bits>=8){o.push((v>>>(bits-8))&255);bits-=8}}return Buffer.from(o)}
exports.totp=(secret,off=0)=>{const c=Math.floor(Date.now()/30000)+off;const b=Buffer.alloc(8);b.writeBigUInt64BE(BigInt(c));const h=crypto.createHmac('sha1',unb32(secret)).update(b).digest();const o=h[19]&15;return String((((h[o]&0x7f)<<24)|(h[o+1]<<16)|(h[o+2]<<8)|h[o+3])%1e6).padStart(6,'0')};
/** Enrols the owner on the fresh database (each script gets its own; see e2e-run.sh) and returns {token, secret}.
 *  Use totp(secret, 1) for a later sign-in in the same 30 s window: a code is accepted only once. */
exports.owner=async()=>{
  const st=(await exports.J('POST','/staff/v1/auth/setup/start',{phone:'+971501234567',setupKey:'local-owner-setup-key-12345'})).j;
  const token=(await exports.J('POST','/staff/v1/auth/setup/confirm',{phone:'+971501234567',code:exports.totp(st.secret)})).j.accessToken;
  return{token,secret:st.secret}};
/** Delivers the verification code the way Meta would (signed webhook). */
exports.webhook=async(intl,code)=>{const raw=JSON.stringify({entry:[{changes:[{value:{messages:[{from:intl,type:'text',text:{body:'x '+code}}]}}]}]});
  await fetch(B+'/webhooks/whatsapp',{method:'POST',headers:{'x-hub-signature-256':'sha256='+crypto.createHmac('sha256','e2e-secret').update(raw).digest('hex'),'content-type':'application/json'},body:raw})};


/** Creates/signs in a customer over the API the way the app does now: wa/start (register intent) -> signed fake
 *  webhook -> poll answers "code_required" (the message alone never creates an account) -> the 6-digit reply code
 *  the worker "sent" through the local mock Meta server (meta.log in the cwd, see e2e-run.sh) -> verify-code.
 *  Returns the access token. */
exports.customerWa=async(phone)=>{
  const intl=phone.replace('+','');
  const st=(await exports.J('POST','/v1/auth/wa/start',{phone,intent:'register'})).j;
  await exports.webhook(intl,st.code);
  const poll=(await exports.J('POST','/v1/auth/wa/poll',{phone,challengeId:st.challengeId,pollToken:st.pollToken})).j;
  if(poll.accessToken)return poll.accessToken;
  if(poll.status!=='code_required')throw new Error('wa poll: '+JSON.stringify(poll));
  const log=process.env.E2E_META_LOG||path.join(process.cwd(),'meta.log');
  for(let i=0;i<50;i++){
    try{const lines=fs.readFileSync(log,'utf8').trim().split('\n').filter(Boolean).map(l=>JSON.parse(l));
      const mine=lines.filter(x=>x.body?.to===intl);const body=mine[mine.length-1]?.body?.text?.body??'';
      const code=/: (\d{6}) /.exec(body)?.[1];
      if(code){const v=(await exports.J('POST','/v1/auth/wa/verify-code',{phone,challengeId:st.challengeId,pollToken:st.pollToken,code})).j;
        if(v.accessToken)return v.accessToken;throw new Error('wa verify-code: '+JSON.stringify(v))}}catch(e){if(!/ENOENT/.test(e.message))throw e}
    await new Promise(r=>setTimeout(r,200))}
  throw new Error('reply code not found in '+log)};

// ---- customer app (web preview) ----
exports.PASSWORD='Truthful2026';
/** Registers a NEW customer in the app UI. Current flow (24 Dec 2026): Welcome -> "إنشاء حساب جديد" ->
 *  name, email, password only (no phone/WhatsApp step on this screen; consents are recorded on create).
 *  The phone argument is kept for call-site compatibility and only seeds the email u<intl>@example.test. */
exports.login=async(p,phone='0501234567',intl='971501234567',name='مستخدم تجريبي')=>{
  await p.goto(APP+'/');await p.waitForTimeout(2500);
  await p.getByRole('button',{name:'إنشاء حساب جديد',exact:true}).first().click();await p.waitForTimeout(600);
  await p.getByPlaceholder('اسمك كما في الهوية').fill(name);
  await p.getByPlaceholder('name@example.com').fill('u'+intl+'@example.test');
  await p.getByPlaceholder('٨+ أحرف، حرف ورقم').fill(exports.PASSWORD);
  await p.getByRole('button',{name:'إنشاء الحساب',exact:true}).last().click();await p.waitForTimeout(4000)};
/** Signs an EXISTING customer in with email + password (registered by login() above).
 *  Current flow: Welcome -> "لديّ حساب · تسجيل الدخول" -> email + password. */
exports.signIn=async(p,phone,intl)=>{
  await p.goto(APP+'/');await p.waitForTimeout(2500);
  await p.getByRole('button',{name:'لديّ حساب · تسجيل الدخول',exact:true}).first().click();await p.waitForTimeout(600);
  await p.getByPlaceholder('name@example.com').fill('u'+intl+'@example.test');await p.getByLabel('كلمة المرور',{exact:true}).first().fill(exports.PASSWORD);
  await p.getByRole('button',{name:'تسجيل الدخول',exact:true}).first().click();await p.waitForTimeout(4000)};
/** New Request (chooser): main service, transaction type, applicant; Continue opens the shared request flow at its first step. */
exports.newRequestUI=async(p,{main='الهوية الإماراتية',action='تجديد الهوية',name='منى العلي',phone='0529990011',notes=''}={})=>{
  await p.getByRole('button',{name:'بدء معاملة'}).first().click();await p.waitForTimeout(1200);
  await p.getByText('اختر الخدمة الرئيسية').first().click();await p.waitForTimeout(800);
  await p.getByText(main,{exact:true}).first().click();await p.waitForTimeout(900);
  if(await p.getByText('اختر نوع المعاملة',{exact:true}).count())await p.getByText(action,{exact:true}).last().click();
  await p.waitForTimeout(1800); // let the picker sheet finish closing before typing (it animates out over the form)
  // type like a person: on the web build, replacing a pre-filled value in one paste is cut by the field's length limit (react-native-web quirk)
  await exports.typeInto(p.getByPlaceholder('الاسم كما في الهوية'),name);await exports.typeInto(p.getByPlaceholder('05XXXXXXXX'),phone);
  if(notes)await p.getByPlaceholder('أي تفاصيل تساعدنا في إنجاز معاملتك').fill(notes);
  await p.getByRole('button',{name:'متابعة'}).first().click();await p.waitForTimeout(1500)};
exports.typeInto=async(loc,text)=>{await loc.fill('');await loc.pressSequentially(text,{delay:15})};
/** The shared request flow: details → documents (uploads) → review & consent → payment (info) → confirm. */
exports.wizardSubmit=async(p,files=['doc.pdf','photo.jpg'])=>{
  await p.getByRole('button',{name:'التالي'}).first().click();await p.waitForTimeout(900);
  // Documents are oval tiles; required ones end with "*". Photos get an image, the rest a PDF.
  const tiles=p.getByRole('button',{name:/^رفع /});await tiles.first().waitFor();const req=[];
  for(let i=0;i<await tiles.count();i++){const t=((await tiles.nth(i).textContent())??'').trim();if(t.includes('*'))req.push(await tiles.nth(i).getAttribute('aria-label'))}
  if(process.env.E2E_DEBUG)console.log('required tiles',req);
  for(const name of req){const f=/صورة شخصية/.test(name)?(files.find(x=>/\.jpe?g$/.test(x))??files[0]):(files.find(x=>/\.pdf$/.test(x))??files[0]);
    const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.getByRole('button',{name,exact:true}).first().click()]);await fc.setFiles(f);await p.waitForTimeout(900)}
  await p.getByRole('button',{name:'التالي'}).first().click();await p.waitForTimeout(900);await p.getByRole('checkbox').last().click();
  await p.getByRole('button',{name:'التالي'}).first().click();await p.waitForTimeout(600);await p.getByRole('button',{name:'التالي'}).first().click();await p.waitForTimeout(600);
  await p.getByText('تأكيد الطلب',{exact:true}).click();await p.waitForTimeout(3500)};
/** Opens My Requests through the tab bar from anywhere (it re-syncs with the server). Never reloads the page: on the web preview the
 *  sign-in lives in memory only (by design), so a reload signs out. Closes open detail screens with their Back button first. */
exports.myRequests=async p=>{
  for(let i=0;i<5&&!(await p.getByText('طلباتي',{exact:true}).count());i++){
    const back=p.getByRole('button',{name:/^(رجوع|العودة)/});if(await back.count())await back.first().click();else await p.mouse.click(350,40);await p.waitForTimeout(700)}
  await p.getByText('الرئيسية',{exact:true}).last().click();await p.waitForTimeout(500); // leave and re-enter so the list refreshes
  await p.getByText('طلباتي',{exact:true}).last().click();await p.waitForTimeout(3500)};
// ---- staff dashboard (served by the API worker at :8788) ----
/** Signs the owner in with the authenticator code (offset 1: the enrolment already used this window's code). */
exports.dashLogin=async(p,secret)=>{await p.goto(B+'/');await p.waitForTimeout(1000);
  await recover(p);await p.getByRole('tab',{name:'تطبيق المصادقة'}).click();await p.getByLabel('رقم الجوال').fill('0501234567');await p.getByLabel('الرمز المكوّن من 6 أرقام').fill(exports.totp(secret,1));
  await p.getByRole('button',{name:'دخول',exact:true}).click();await p.waitForTimeout(1800);
  const later=p.getByRole('button',{name:'لاحقاً'});if(await later.count())await later.first().click()}; // the "enable fingerprint" banner
exports.B=B;exports.APP=APP;
