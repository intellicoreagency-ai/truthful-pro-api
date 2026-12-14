# حزمة إطلاق Google Play — تطبيق العملاء (فُحص 14 ديسمبر 2026)

الحزمة: `com.truthfulclearance.pro` · الإصدار 0.1.0 · Expo 58 / RN 0.88.

## 1. نتيجة الفحص
| البند | الحالة |
|---|---|
| `tsc --noEmit` | نظيف |
| اختبارات `mobile` (`npm test`) | كلها PASS |
| `expo-doctor` | 18/20؛ الفشلان بسبب حجب الشبكة في الجلسة (api.expo.dev)، يُعاد تشغيله على جهازك |
| رفع المستندات | عبر منتقي ملفات النظام (PDF/JPG/PNG حتى 5MB): **لا يحتاج صلاحية** |
| صورة الحساب | منتقي صور النظام، يحتاج `requestMediaLibraryPermissionsAsync` |
| الكاميرا | **لا توجد ميزة كاميرا في الكود اليوم**، و`cameraPermission:false` في `app.json` |
| الهاتف / الميكروفون | غير مستعملان، يجب حجبهما صراحة (انظر 2) |

### مانع حرج: عنوان الـ API في بناء الإنتاج
`src/api.ts` يقرأ `EXPO_PUBLIC_API_URL`، و**إذا كان فارغًا يعمل التطبيق دون شبكة**. ملف `eas.json` يحدد العنوان لـ staging فقط، وبناء `production` لا يحمله. بناء الإنتاج بدونه يُنتج تطبيقًا غير متصل. الحل: `eas env:create --environment production --name EXPO_PUBLIC_API_URL --value https://<نطاق الـ API الإنتاجي> --visibility plaintext`، مع ربط `production` بالبيئة `production` في `eas.json`. يحتاج قرارك لنطاق الإنتاج (لا نستعمل staging).

## 2. الصلاحيات (قرارك: كاميرا + ملفات، بلا هاتف ولا ميكروفون)
- **الملفات:** لا إضافة. منتقي النظام يكفي، وهو الأفضل لسياسة Play.
- **الكاميرا:** لا تُضاف `CAMERA` إلا مع ميزة فعلية («تصوير المستند»)، وإلا يعدّها Play صلاحية غير مستعملة. الميزة المقترحة: عند الضغط على «رفع الملف» يظهر خياران (تصوير بالكاميرا / اختيار ملف) باستعمال `expo-image-picker.launchCameraAsync`، ثم تمر الصورة في التحقق نفسه. تغيير الإعداد:
  - `expo-image-picker`: `cameraPermission` = «TRUTHFUL PRO uses the camera only when you choose to photograph a document.»
  - `android.blockedPermissions`: `android.permission.RECORD_AUDIO` و`android.permission.READ_PHONE_STATE` و`android.permission.READ_PHONE_NUMBERS` (والميكروفون في `microphonePermission:false` موجود).
- **شرط لازم قبل تفعيل الكاميرا (قرارك):** سياسة الخصوصية المعتمدة تقول حرفيًا «لا نستخدم الكاميرا أو الميكروفون» (`mobile/src/legal.ts` البند 3، وترجماتها الخمس في `legalTranslations.ts`) ونسختها `2026-11-22`. يجب تعديلها إلى: «نستخدم الكاميرا فقط حين تختار تصوير مستند، ولا نستخدم الميكروفون»، مع رفع `LEGAL_VERSION`. لن أعدّل نصًا قانونيًا اعتمدتَه دون موافقتك.

## 3. بنود يلزمك إنهاؤها
1. حساب Google Play Console (يُفضَّل باسم الشركة). الحسابات الشخصية الجديدة تحتاج اختبارًا مغلقًا (12 مختبرًا / 14 يومًا حسب القواعد الحالية؛ تحقق منها).
2. نطاق الـ API الإنتاجي + `EXPO_PUBLIC_API_URL` (المانع أعلاه).
3. حساب مراجعة (بريد + كلمة مرور) في الإنتاج، مع الملاحظة أن التسجيل الجديد يحتاج رسالة واتساب.
4. شروط الاستخدام ما زالت مسودة (`LEGAL_VERSION`).
5. واتساب Meta الحقيقي، وفاحص الفيروسات، ومفاتيح الإنتاج.
6. معالجة: الـ APK يُنزَّل مرتين عند أول تثبيت (مسجَّل في `LAUNCH-NOTES-AR.md`).
7. البناء: `eas build -p android --profile production` (ينتج AAB). **لا أبني إلا إذا كتبتَ «ابنِ».**

## 4. بيانات المتجر (مسودة)
**الاسم (≤30):** TRUTHFUL PRO — تخليص المعاملات
**وصف قصير (≤80):** AR: «تخليص معاملاتك الحكومية في دبي: قدّم طلبك وتابعه بسهولة.» · EN: «Government document clearance in Dubai: request and track in one app.»
**وصف كامل (AR):**
تروثفل برو تطبيق خدمات تخليص المعاملات في دبي والإمارات للأفراد والشركات. اختر الخدمة، ارفع مستنداتك بأمان، ووافق على عرض السعر المكتوب، ثم تابع حالة طلبك حتى التسليم. خدماتنا: الإقامة والتأشيرات، الهوية الإماراتية والفحص الطبي، تأسيس الشركات والرخص، العمل (وزارة الموارد البشرية)، تصديق المستندات، المحاكم والخدمات القانونية، عقود الإيجار (إيجاري). بياناتك مشفّرة، ويمكنك حذف حسابك وتصدير بياناتك من داخل التطبيق.
**Full description (EN):** TRUTHFUL PRO handles government transactions in Dubai and the UAE for individuals and companies. Choose a service, upload your documents securely, approve a written quotation, and track your request until delivery. Services: residency and visas, Emirates ID and medical, company formation and licences, labour (MOHRE), document attestation, courts and legal, Ejari. Your data is encrypted; you can delete your account and export your data inside the app.
**الفئة:** Business. **المحتوى:** لا إعلانات ولا مشتريات داخل التطبيق.

## 5. Data Safety (يُدخل في Play Console)
- يُجمع ويُربط بالمستخدم: الاسم، البريد، رقم الهاتف، **مستندات** (جواز، هوية، إقامة، رخص، عقود)، إثباتات الدفع، (صور المستندات إن فُعّلت الكاميرا).
- لا موقع، لا جهات اتصال، لا ميكروفون، لا تتبع ولا إعلانات، لا مشاركة لأغراض تسويقية.
- المشاركة: الجهات الحكومية بالقدر اللازم لمعاملة العميل، ومزوّدو الاستضافة (Cloudflare).
- مشفّر أثناء النقل (HTTPS). حذف البيانات: من داخل التطبيق (حذف الحساب)، ورابط سياسة الخصوصية العام: `https://<نطاق الـ API>/legal/privacy`.

## 6. ملاحظات المراجع (App access)
بيانات حساب المراجعة تُدخَل في نموذج App access. الملاحظة: «حساب للتجربة؛ لا تحذفه. تسجيل حساب جديد يتطلب إرسال رسالة واتساب لتأكيد الرقم، وهذا غير متاح للمراجع.»

## 7. الشعار والأصول
المقترح في `docs/logo-proposal/` (مولَّد من `build.cjs` من SVG واحد): أيقونة بحرف T فقط على كحلي مع حلقة ذهبية بدل الشعار الحالي المزدحم بنصوص صغيرة لا تُقرأ على الشاشة الرئيسية.
| الملف | يستبدل | الاستعمال |
|---|---|---|
| `icon-1024.png` | `mobile/assets/app/icon.png` | أيقونة iOS |
| `adaptive-foreground-1024.png` | `adaptive-icon.png` | Android adaptive (خلفية `#0A1430`) |
| `adaptive-monochrome-1024.png` | `adaptive-icon-mono.png` | أيقونة Android 13 الموحّدة |
| `splash-1024.png` | `splash-icon.png` | شاشة البداية |
| `favicon-196.png` | `favicon.png` | الويب |
| `play-icon-512.png` | — | أيقونة المتجر 512×512 |
| `play-feature-1024x500.png` | — | الرسم المميز |
لقطات الشاشة (2–8، هاتف) تُلتقط من التطبيق الإنتاجي بعد حل المانع في القسم 1.
