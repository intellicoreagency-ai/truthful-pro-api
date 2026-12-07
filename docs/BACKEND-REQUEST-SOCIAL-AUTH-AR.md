# طلب للباك إند (Codex): الدخول بـ Google وApple

**السياق:** تطبيق TRUTHFUL PRO (Expo) يضيف أزرار «الدخول بـ Google» و«الدخول بـ Apple». البصمة تعمل كلها داخل الجهاز ولا تحتاج شيئًا من الباك إند.
**الكود الحالي:** `api/src/index.ts` (Hono على Cloudflare Workers + D1). الجلسات عبر `issueSession(c, userId)`، والتحقق من الرقم عبر واتساب (`/v1/auth/wa/start` و`/v1/auth/wa/poll`).

## قيود إلزامية (قرار المالك)
- **Staging فقط.** ممنوع لمس `main` الإنتاج أو الـ Worker `truthful-pro-api`.
- ممنوع إعادة تشغيل أي migration مطبّقة. راجع آخر رقم في `api/migrations/` واستعمل الرقم التالي الحر (ملاحظة: فرع قديم كان فيه `0019_rate_limit_expiry.sql`، فتحقق من التعارض).
- **رقم الواتساب إلزامي لكل حساب.** عمود `users.phone_hash` هو `NOT NULL UNIQUE`، ولا يُنشأ مستخدم بلا رقم مؤكَّد. لذلك الدخول الاجتماعي **لا ينشئ حسابًا بنفسه**: الحساب الجديد يمرّ بتأكيد الواتساب أولًا.
- لا أسرار في المستودع. المعرّفات (Client IDs) تُوضع في `[vars]`، وأي سر عبر Worker secrets.

## التصميم المطلوب

### 1) جدول الهويات المرتبطة (migration جديد)
```sql
CREATE TABLE user_identities (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  provider TEXT NOT NULL CHECK (provider IN ('google','apple')),
  subject TEXT NOT NULL,          -- حقل sub من ID token
  email_hash TEXT,                -- HMAC(PEPPER) للبريد إن وُجد، للمطابقة فقط
  created_at INTEGER NOT NULL
);
CREATE UNIQUE INDEX idx_identity_provider_subject ON user_identities(provider, subject);
CREATE INDEX idx_identity_user ON user_identities(user_id);
```

### 2) `POST /v1/auth/social` (بلا مصادقة)
طلب:
```json
{ "provider": "google" | "apple", "idToken": "<JWT>", "nonce": "<raw nonce>", "fullName": "اختياري (Apple يرسله أول مرة فقط)" }
```
الخطوات:
1. تحقّق من الـ ID token بالتوقيع (RS256) مقابل JWKS:
   - Google: `https://www.googleapis.com/oauth2/v3/certs`، `iss` = `https://accounts.google.com` أو `accounts.google.com`، و`aud` ضمن `GOOGLE_CLIENT_IDS` (قائمة مفصولة بفواصل: Web + Android + iOS).
   - Apple: `https://appleid.apple.com/auth/keys`، `iss` = `https://appleid.apple.com`، و`aud` ضمن `APPLE_CLIENT_IDS`.
   - تحقق من `exp`، وفي Apple تحقق أن `nonce` في الـ token = SHA-256 لـ `nonce` المُرسل. خزّن JWKS في cache لمدة قصيرة.
2. ابحث في `user_identities` عن `(provider, subject)`:
   - **موجود** وحسابه غير محذوف → أعد جلسة عادية: `{ accessToken, refreshToken, isNewUser:false, status:"signed_in" }` عبر `issueSession`، مع `audit('auth.social_login')`.
   - **غير موجود** → **لا تربط ولا تنشئ**. أعد `{ status:"phone_required", linkToken }`. و`linkToken` رمز عشوائي قصير العمر (10 دقائق)، يُحفظ مجزّأً (hash) مرتبطًا بـ `provider+subject+email_hash`، ويُستعمل مرة واحدة.
   - لا تعتمد على تطابق البريد وحده للربط التلقائي بحساب موجود (خطر الاستيلاء على حساب).
3. حدّ معدّل: بالـ IP وبـ subject، كما في `/v1/auth/login`، مع `too_many_requests`.
4. الأخطاء بصيغة النظام الحالية: `invalid_request` (400)، `invalid_token` (401)، `too_many_requests` (429).

### 3) `POST /v1/auth/social/link` (**مصادقة مطلوبة** بجلسة)
طلب: `{ "linkToken": "..." }`
- يُستدعى بعد أن يؤكد العميل رقمه عبر واتساب (فتصبح عنده جلسة، ويكون المستخدم قد أُنشئ).
- تحقق من `linkToken` (صالح، لم يُستعمل، لم ينتهِ)، ثم أضف صفًا في `user_identities` للمستخدم الحالي، واستهلك الرمز.
- إن كانت `(provider, subject)` مربوطة بمستخدم آخر → `409 identity_taken`.
- رد: `{ "ok": true }`، مع `audit('auth.social_link')`.

### 4) تدفق العميل (للتوضيح)
- الدخول: التطبيق يحصل على `idToken` من Google/Apple → `POST /v1/auth/social`.
  - `signed_in` → يدخل.
  - `phone_required` → شاشة التسجيل الحالية (الاسم + رقم الواتساب + تأكيده) → بعد التأكيد يستدعي `/v1/auth/social/link` بالـ `linkToken`.

### 5) أمور إضافية
- **حذف الحساب** (`DELETE /v1/me`): احذف صفوف `user_identities` للمستخدم. (Apple تشترط في مراجعة المتجر أن يعمل حذف الحساب بالكامل داخل التطبيق.)
- `GET /v1/me`: أضف `identities: ["google"|"apple"]` ليعرف التطبيق ما هو مربوط.
- أضف `GOOGLE_CLIENT_IDS` و`APPLE_CLIENT_IDS` إلى `Env` في `types.ts` وإلى `wrangler.toml` (staging فقط)، **فارغتين** حتى أزوّدك بالقيم.

## الاختبارات المطلوبة (vitest، في `api/test/`)
- توقيع خاطئ، `aud` خاطئ، `exp` منتهٍ، `nonce` خاطئ (Apple) → `invalid_token`.
- هوية غير مرتبطة → `phone_required` ولا يُنشأ مستخدم.
- ربط ثم دخول → `signed_in` بنفس المستخدم.
- `linkToken` يُستعمل مرة واحدة فقط، ومنتهي الصلاحية يُرفض.
- `identity_taken`.
- حدّ المعدّل.
- حذف الحساب يزيل الهويات.
الاختبارات الحالية (132) يجب أن تبقى كلها ناجحة.

## التسليم
فرع جديد على staging، وصف بما تغيّر، ونتيجة الاختبارات. **لا تدفع إلى `main`**، ولا تنشر قبل أن أراجع.

---
## (اختياري، طلب منفصل) إصلاحات أمنية ضاعت من فرع قديم
لو لم تكن موجودة بعد: حدود حجم الـ body، وانتهاء صلاحية عدّاد rate-limit، وانتهاء صلاحية صفوفه (migration). تحقق أولًا هل هي في الفرع الحالي.

---
## طلب إضافي (صغير): رابط العودة إلى التطبيق بعد تأكيد واتساب
**المشكلة:** بعد أن يضغط العميل «إرسال» في واتساب يبقى داخل واتساب، وواتساب لا يعيده للتطبيق تلقائيًا (لا يوجد callback).
**الحل:** في ردّ التأكيد الموجود أصلًا في `POST` webhook (`api/src/index.ts`، حيث يُرسل «تم التحقق ✅ ارجع إلى التطبيق»)، أضف **رابط https** يفتح التطبيق بلمسة:
- نص الرد: `تم التحقق ✅ اضغط للرجوع إلى التطبيق: https://truthfulclearance.com/open`
- (الروابط https قابلة للضغط في واتساب، أما `truthfulpro://` فلا تكون قابلة للضغط دائمًا.)
- اجعل الرابط من متغيّر `APP_RETURN_URL` في `Env` (فارغ افتراضيًا: إن كان فارغًا يبقى النص الحالي بلا رابط).
- صفحة `/open` على موقع truthfulclearance.com (تُنفَّذ عندنا في الموقع، وليست من مسؤولية الباك إند): تحاول فتح `truthfulpro://` ثم تعرض أزرار المتجر إن لم يكن التطبيق مثبّتًا.
- الرد يبقى داخل نافذة الـ 24 ساعة (مجاني)، وفشله غير مؤثر كما هو الآن.
- اختبار: وجود الرابط في الرد عند ضبط المتغير، وغيابه عند تركه فارغًا.
