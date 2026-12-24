# إعداد تسجيل الدخول بـ Apple (Sign in with Apple) — خطوات المالك

> الحالة اليوم: زر Apple ظاهر في شاشات الترحيب والدخول وإنشاء الحساب (ويب وجوال) لكنه معطّل
> مع وسم «قريبًا». يتفعّل تلقائيًا بمجرد اكتمال الإعداد أدناه — بدون أي تعديل على واجهة المستخدم.
> **لا ترسل أي مفتاح أو ملف `.p8` في المحادثة أبدًا.** أنت تُدخل القيم بنفسك في الملفات/Cloudflare
> كما هو موضّح، وتحفظ الملفات السرية في الخزنة (Vault).

## ما الذي يحتاجه الكود الحالي فعلًا؟

التحقق الحالي في الـ API (`api/src/social.ts`) يتحقق من توقيع رمز Apple (ID token) عبر مفاتيح
Apple العامة (JWKS) ومن أن الجمهور `aud` ضمن `APPLE_CLIENT_IDS`. لذلك التفعيل يحتاج فقط:

1. **Services ID** للويب (يُنشأ في Apple Developer).
2. وضعه في التطبيق وفي الـ API (القسم «أين توضع القيم» أدناه).

أما مفتاح **`.p8`** و **Team ID** و **Key ID** فلا يستخدمها الكود الحالي؛ تُطلب فقط لاحقًا إذا
أضفنا تبادل الرموز من الخادم (refresh token / إلغاء الحساب عند الحذف). أنشئها واحفظها في الخزنة
من الآن حتى لا نعيد العمل، لكن لا تضعها في المستودع (repo) ولا في المحادثة.

## الخطوة 1 — التأكد من App ID (للآيفون)

- في [Apple Developer](https://developer.apple.com/account) ← **Certificates, Identifiers & Profiles**
  ← **Identifiers**: تأكد أن App ID التالي موجود ومفعّلة فيه قدرة **Sign in with Apple**:
  - `com.truthfulclearance.pro` — وهو نفسه `ios.bundleIdentifier` في `mobile/app.json`
    (وفيه أيضًا `"usesAppleSignIn": true` وإضافة `expo-apple-authentication` جاهزة).
- هذا هو «Primary App ID» الذي ستربط به Services ID والمفتاح في الخطوات التالية.
  (نسخة المدير `com.truthfulclearance.manager` منفصلة ولا تحتاج Apple حاليًا.)

## الخطوة 2 — إنشاء Services ID (للويب)

1. **Identifiers** ← زر **+** ← اختر **Services IDs** ← **Continue**.
2. **Description**: مثل `TRUTHFUL PRO Web`.
3. **Identifier**: معرّف فريد بصيغة نطاق معكوس، **مختلف عن Bundle ID**، مثال:
   `com.truthfulclearance.pro.web` — هذا مجرد مثال؛ اختر القيمة وسجّلها حرفيًا كما هي،
   فهي التي ستُوضع في الكود.
4. **Continue** ← **Register**.
5. افتح Services ID الذي أنشأته، فعّل **Sign in with Apple**، ثم **Configure**:
   - **Primary App ID**: اختر `com.truthfulclearance.pro`.
   - **Domains and Subdomains** (بدون `https://`):
     - `app.truthfulclearance.com`
     - `truthful-pro-app-staging.pages.dev`
   - **Return URLs** (الكود يستخدم أصل الموقع نفسه `window.location.origin` مع نافذة منبثقة،
     لذلك بدون أي مسار بعد النطاق):
     - `https://app.truthfulclearance.com`
     - `https://truthful-pro-app-staging.pages.dev`
   - **Next** ← **Done** ← **Continue** ← **Save**.
6. **التحقق من ملكية النطاق**: إذا طلب Apple تنزيل ملف
   `apple-developer-domain-association.txt`، نزّله وضعه في المستودع في المسار:
   `mobile/public/.well-known/apple-developer-domain-association.txt`
   (Expo ينسخ `mobile/public` إلى جذر نسخة الويب، فيصبح متاحًا على
   `https://app.truthfulclearance.com/.well-known/apple-developer-domain-association.txt`
   وعلى نطاق staging أيضًا بعد النشر)، ثم ارجع لصفحة Apple واضغط **Verify**.
   ملاحظة: هذا الملف ليس سريًا. إن رفض Apple التحقق من نطاق `pages.dev` الفرعي،
   جرّب Apple على نطاق الإنتاج فقط واترك staging بدونها.

## الخطوة 3 — إنشاء مفتاح Sign in with Apple ‏(`.p8`) وحفظه

1. **Certificates, Identifiers & Profiles** ← **Keys** ← زر **+**.
2. **Key Name**: مثل `TRUTHFUL PRO Sign in with Apple`.
3. فعّل **Sign in with Apple** ← **Configure** ← اختر Primary App ID:
   `com.truthfulclearance.pro` ← **Save**.
4. **Continue** ← **Register** ← **Download**: يُنزَّل ملف `.p8` **مرة واحدة فقط** —
   احفظه مباشرة في الخزنة (Vault). لا يُرفع إلى المستودع ولا يُرسل في المحادثة.
5. سجّل في الخزنة أيضًا:
   - **Key ID**: يظهر في صفحة المفتاح بعد إنشائه.
   - **Team ID**: من **Membership details** في حساب Apple Developer (أعلى الصفحة/قسم العضوية).
6. عند الحاجة مستقبلًا (تبادل رموز/إلغاء)، تُدخل أنت هذه القيم بنفسك كأسرار في Cloudflare
   (Worker secrets) — لا حاجة لأي منها لتفعيل الزر اليوم.

## الخطوة 4 — أين توضع القيم في هذا المستودع؟

| القيمة | المكان بالضبط | ملاحظة |
|---|---|---|
| Services ID | `mobile/src/auth/social.ts` ← `APPLE.web` (حاليًا `''`) | قيمة عامة، ليست سرًا |
| Bundle ID للآيفون | `mobile/src/auth/social.ts` ← `APPLE.ios` | موجود أصلًا: `com.truthfulclearance.pro` |
| علم اكتمال إعداد الـ API | `mobile/src/auth/social.ts` ← `APPLE_API_CONFIGURED` | يُقلب إلى `true` في نفس تعديل التفعيل، بعد نشر الـ API بالإعداد التالي |
| جمهورا الرمز في الـ API | `api/wrangler.toml` ← `APPLE_CLIENT_IDS` في `[vars]` (إنتاج) وفي `[env.staging.vars]` (تجريبي) | الصيغة: `"<Services ID>,com.truthfulclearance.pro"` — يوجد سطر مُعلَّق جاهز في الملف؛ أزل التعليق وضع القيمة. النوع مُعرَّف أصلًا في `api/src/types.ts` (`Env.APPLE_CLIENT_IDS`) |
| ملف التحقق من النطاق | `mobile/public/.well-known/apple-developer-domain-association.txt` | فقط إن طلبه Apple في الخطوة 2 |
| `.p8` / Key ID / Team ID | **الخزنة فقط** (ولاحقًا Cloudflare Worker secrets بيدك) | لا تدخل المستودع ولا المحادثة أبدًا |

بعد وضع القيم: نشر الـ API ثم نسخة الويب (بموافقة المالك لكل خطوة نشر كالمعتاد)،
وسيختفي وسم «قريبًا» ويعمل الزر تلقائيًا لأن `socialReady('apple')` في `social.ts` تصبح `true`
(على الويب عند وجود Services ID، وعلى iOS بالـ Bundle ID). أندرويد يبقى «قريبًا» حتى يُبنى
مسار Apple له.

## الخطوة 5 — اختبار التفعيل

1. على staging أولًا (`https://truthful-pro-app-staging.pages.dev`): اضغط Apple في شاشات
   الترحيب والدخول وإنشاء الحساب، أكمل نافذة Apple، وتأكد من الدخول/إنشاء الحساب.
2. جرّب حساب Apple بلا بريد ظاهر (Hide My Email) وحسابًا بريده مستخدم أصلًا بكلمة مرور.
3. على iOS (TestFlight): تأكد أن ورقة Apple الأصلية تظهر وأن الدخول يكتمل —
   جمهور الرمز هنا هو Bundle ID، لذلك يجب وجوده في `APPLE_CLIENT_IDS` كما في الجدول.
4. إن ظهر خطأ `not_configured` من الـ API فمعناه أن `APPLE_CLIENT_IDS` غير منشورة بعد
   على تلك البيئة؛ وإن ظهر خطأ نطاق/Return URL فراجع الخطوة 2 حرفيًا (بدون مسار زائد).
