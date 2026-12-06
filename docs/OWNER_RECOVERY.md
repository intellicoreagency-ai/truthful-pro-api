# استرداد دخول المالك — الطريق الأخير

استعمل هذه الوثيقة فقط إذا فقدت **كل** طرق الدخول: البصمة على الجهازين، وتطبيق المصادقة، وواتساب.
هي خطر متبقٍّ قبله المالك في 7 ديسمبر 2026 (`docs/BACKOFFICE_PHASE0.md`). لا تحتوي أي سر؛ الأسرار تُدخل وقت التنفيذ فقط.

## قبل أن تبدأ
- **في الحالات العادية لا تحتاجها:** إن عمل تطبيق المصادقة أو واتساب، ادخل من «لا أستطيع استعمال البصمة · أول دخول»، ثم من «الأمان» احذف الجهاز المفقود وسجّل البصمة على الجهاز الجديد.
- تحتاج: الدخول إلى حساب Cloudflare (مالك الحساب)، وNode.js على جهاز موثوق.
- إذا تغيّر رقمك أيضاً تحتاج نسخة `PEPPER` المحفوظة خارج النظام (انظر `docs/BACKUP_RESTORE.md`: مدير كلمات المرور أو النسخة المختومة).

## الحالة أ — رقمك نفسه، لكن لا بصمة ولا تطبيق مصادقة

1. على جهازك الموثوق، أنشئ مفتاح إعداد مؤقتاً وبصمته:
   ```bash
   node -e "const k=require('crypto').randomBytes(24).toString('base64url');console.log('KEY=',k);console.log('HASH=',require('crypto').createHash('sha256').update(k).digest('hex'));console.log('EXPIRES=',Date.now()+3600000)"
   ```
   احتفظ بـ `KEY` لنفسك فقط. لا تلصقه في أي مكان غير شاشة الدخول.
2. في Cloudflare: Workers & Pages ← D1 ← قاعدة البيانات (staging أو production) ← Console. نفّذ، مع وضع `HASH` و`EXPIRES`:
   ```sql
   SELECT id FROM staff WHERE role='owner';
   -- استبدل OWNER_ID بالناتج
   DELETE FROM staff_passkeys WHERE staff_id='OWNER_ID';
   DELETE FROM staff_sessions WHERE staff_id='OWNER_ID';
   UPDATE staff SET totp_enabled=0, enroll_hash='HASH', enroll_expires=EXPIRES WHERE id='OWNER_ID';
   ```
3. افتح تطبيق المدير ← «لا أستطيع استعمال البصمة · أول دخول» ← تبويب «أول دخول». أدخل رقمك و`KEY`، ثم امسح الرمز في تطبيق المصادقة وأدخل أول رمز.
4. من «الأمان» سجّل البصمة على جهازين.
5. المفتاح المؤقت ينتهي بعد ساعة، ويُمسح تلقائياً بعد أول تفعيل.

## الحالة ب — تغيّر رقمك أيضاً

قبل الحالة أ، اربط الرقم الجديد بحسابك:

1. على جهازك الموثوق (ضع `PEPPER` من النسخة المحفوظة، والرقم الجديد بصيغة `+9715XXXXXXXX`):
   ```bash
   PEPPER='...' PHONE='+9715XXXXXXXX' node -e "const c=require('crypto');console.log(c.createHmac('sha256',Buffer.from(process.env.PEPPER,'base64')).update('phone:'+process.env.PHONE).digest('hex'))"
   ```
2. في D1 Console:
   ```sql
   UPDATE staff SET phone_hash='NEW_PHONE_HASH' WHERE id='OWNER_ID';
   ```
3. أكمل الحالة أ بالرقم الجديد.
4. بعدها، حدّث `OWNER_PHONE` في أسرار الـ Worker إلى الرقم الجديد.

ملاحظة: الرقم المعروض في «الفريق» يبقى القديم حتى تعدّله من اللوحة، لأنه مخزّن مشفّراً بمفتاح آخر. الدخول يعتمد على `phone_hash` فقط.

مُختبرة آلياً: `api/test/api.test.ts` — «last-resort recovery (docs/OWNER_RECOVERY.md, case A)».

## بعد الاسترداد
- راجع «الأمان» و«سجل التدقيق» للتأكد ألا جهاز غريب مسجّل.
- احذف من سجل الأوامر في جهازك أي سطر فيه `PEPPER` أو `KEY`.
